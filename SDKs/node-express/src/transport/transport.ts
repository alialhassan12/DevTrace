import { MAX_RETRY_DELAY_MS, SDK_NAME, SDK_VERSION } from "../config/defaults.js";
import type { MonitoringEvent } from "../types/monitoring-event.js";
import { EventQueue } from "./event-queue.js";

export interface TransportConfig{
    endpoint:string;
    apiKey:string;
    batchSize:number;  // max events per HTTP request; flush as soon as this many are waiting
    flushIntervalMs:number; // every N ms, send whatever is waiting, even if it's less than a full batch
    maxQueueSize:number; // max events held in memory; beyond this the oldest are dropped
    timeoutMs:number; // give up on an HTTP request after N ms
    maxRetries:number; // retries AFTER the first try; 3 → at most 4 tries per batch
    retryBaseDelayMs:number; // first backoff wait; doubles each retry. Tests can set it to ~10ms
}

/**
 * What ONE attempt to send a batch produced. `send` only reports this;
 * `sendWithRetry` decides what to do about it.
 *
 * - ok:    Laravel accepted the batch (2xx).
 * - retry: a temporary problem (429, 5xx, network error, timeout). Trying again may work.
 *          `retryAfterMs` is set ONLY when the server told us how long to wait (429 Retry-After).
 *          `reason` is kept so the final "gave up" warning can say what went wrong.
 * - drop:  a permanent problem (401, 403, 400, 413, 422, ...). The same request will
 *          fail the same way every time, so retrying is pointless.
 */
type SendResult =
    | { kind:"ok" }
    | { kind:"retry"; reason:string; retryAfterMs?:number }
    | { kind:"drop"; status:number };

/**
 * Wait milliseconds, as something you can `await`.
 * setTimeout alone does NOT pause your code; it schedules a function for later and
 * returns immediately. Wrapping it in a Promise lets `await sleep(1000)` actually pause
 * this async function (without blocking the rest of the app).
 *
 * unref(): a pending retry wait shouldn't keep the process alive by itself.
 */
const sleep = (ms:number):Promise<void> =>
    new Promise((resolve) => {
        setTimeout(resolve, ms).unref();
    });

/**
 * Read a Retry-After header and turn it into milliseconds.
 * The header is usually a number of SECONDS (""5), but HTTP also allows a date
 * ("Wed, 21 Oct 2026 07:28:00 GMT"). Returns undefined when it's missing or unreadable,
 * so the caller falls back to normal backoff.
 */
const parseRetryAfter = (header:string | null):number | undefined => {
    if (header === null) return undefined;

    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) {
        return seconds * 1000; // seconds → milliseconds
    }

    const date = Date.parse(header);
    if (!Number.isNaN(date)) {
        return Math.max(0, date - Date.now());
    }

    return undefined;
};

/**
 * Turn a fetch failure into a short, useful reason for the warning message.
 * fetch's own message is always just "fetch failed"; the real reason
 * (ECONNREFUSED, ENOTFOUND, ...) is in error.cause.code.
 */
const describeNetworkError = (error:unknown):string => {
    if (error instanceof Error) {
        if (error.name === "TimeoutError") return "request timed out"; // from AbortSignal.timeout
        const code = (error.cause as { code?:unknown } | undefined)?.code;
        if (typeof code === "string") return code;
        return error.message;
    }
    return String(error);
};

export class Transport{
    private readonly queue:EventQueue;
    private readonly timer:NodeJS.Timeout;
    private flushing:Promise<void> | null =null;

    constructor(private readonly config:TransportConfig){
        this.queue=new EventQueue(config.maxQueueSize);

        // Flush every flushIntervalMs, even if a full batch isn't waiting,
        // so a quiet app's few events still reach the dashboard.
        this.timer=setInterval(()=>{
            void this.flush();
        },config.flushIntervalMs);

        // A running timer normally keeps Node alive. unref() says:
        // "if I'm the only thing left, let the process exit."
        // Without it, any app using the SDK could never exit on its own.
        this.timer.unref();
    }

    enqueue(event:MonitoringEvent):void{
        this.queue.push(event);

        // A full batch is waiting, so send now instead of waiting for the timer.
        // `void` = start it, don't wait. The user's request continues immediately.
        if(this.queue.size >= this.config.batchSize){
            void this.flush();
        }

    }

    /**
     * "Send everything that's waiting, now."
     * Only one flush runs at a time; extra calls wait on the one already running.
     */
    flush():Promise<void>{
        if(this.flushing){
            return this.flushing;
        }

        // No flush running: start one, and remember it in `flushing`.
        // .finally() runs when it ends (success OR failure) and clears
        // `flushing`, so the next flush() call is allowed to start a new one.
        this.flushing=this.drain().finally(()=>{
            this.flushing=null;
        });

        return this.flushing;
    }

    /**
     * Keep sending batches until the queue is empty.
     * 120 waiting, batchSize 50 → sends 50, then 50, then 20.
     * Batches go one after another (await), never in parallel.
     * While a batch is retrying, new events wait in the queue (its cap protects memory).
     */
    private async drain():Promise<void>{
        while(this.queue.size>0){
            const batch=this.queue.take(this.config.batchSize);
            await this.sendWithRetry(batch);
        }
    }

    /**
     * Try ONE batch up to 1 + maxRetries times, waiting between tries.
     *
     * Every try happens INSIDE the loop and is awaited, so we always look at the
     * result before deciding anything. The moment a try succeeds we stop, so no
     * extra requests and no duplicates. The first try is simply attempt 0.
     *
     * Like send(), this never throws (it only logs), so the un-awaited
     * `void this.flush()` calls can never become unhandled rejections.
     */
    private async sendWithRetry(batch:MonitoringEvent[]):Promise<void>{
        const maxRetries = this.config.maxRetries;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            const result = await this.send(batch);

            // Delivered: done with this batch.
            if (result.kind === "ok") {
                return;
            }

            // Permanent failure: retrying would send the same request and fail the same way.
            if (result.kind === "drop") {
                console.warn(
                    `[DevTrace] ingestion rejected the batch (HTTP ${result.status}); dropped ${batch.length} events`
                );
                return;
            }

            // From here on, result.kind is "retry". TypeScript knows that too:
            // the two `return`s above narrowed the type, so result.reason is available.

            // That was the last allowed try: give up on this batch.
            if (attempt === maxRetries) {
                console.warn(
                    `[DevTrace] gave up after ${attempt + 1} attempts (last error: ${result.reason}); dropped ${batch.length} events`
                );
                return;
            }

            // Wait before the next try. `await` really pauses this loop
            await sleep(this.retryDelay(attempt, result.retryAfterMs));
        }
    }

    /**
     * How long to wait before the next try.
     *
     * - If the server sent Retry-After, obey it: it knows its own load best.
     *   It REPLACES backoff (not multiplied by it).
     * - Otherwise exponential backoff: base * 2^attempt → 1s, 2s, 4s with base 1000.
     *   Each failure waits longer, giving a struggling server room to recover.
     * - Jitter: multiply by a random 1.0–1.5. If 1000 apps fail at the same moment,
     *   without jitter they'd all retry at the same moment too and knock the server
     *   over again; jitter spreads them out.
     * - Always capped at MAX_RETRY_DELAY_MS (30s), even when the server asks for more.
     */
    private retryDelay(attempt:number, retryAfterMs?:number):number {
        if (retryAfterMs !== undefined) {
            return Math.min(retryAfterMs, MAX_RETRY_DELAY_MS);
        }

        const backoff = this.config.retryBaseDelayMs * 2 ** attempt;
        const jitter = 1 + Math.random() * 0.5;
        return Math.min(backoff * jitter, MAX_RETRY_DELAY_MS);
    }

    /**
     * ONE HTTP request with one batch. It only REPORTS what happened (SendResult);
     * it never logs and never throws. Deciding what to do is sendWithRetry's job.
     */
    private async send(batch:MonitoringEvent[]):Promise<SendResult>{
        try {
            const response=await fetch(this.config.endpoint,{
                method:"POST",
                headers:{
                    "Content-Type":"application/json",
                    "Authorization":`Bearer ${this.config.apiKey}`,
                    // Tells the backend which SDK and version sent this (useful for debugging).
                    "User-Agent":`devtrace-${SDK_NAME}/${SDK_VERSION}`
                },
                body:JSON.stringify({events:batch}),
                signal:AbortSignal.timeout(this.config.timeoutMs)
            });

            // Read (and ignore) the body. If we don't, Node keeps the
            // connection busy until garbage collection gets around to it.
            await response.text();

            // 2xx: delivered.
            if (response.ok) {
                return { kind:"ok" };
            }

            // 429 Too Many Requests: "slow down", not "never". The server may say how long.
            if (response.status === 429) {
                return {
                    kind:"retry",
                    reason:"HTTP 429",
                    retryAfterMs:parseRetryAfter(response.headers.get("retry-after")),
                };
            }

            // 5xx: the server had a problem; it may be temporary (restart, overload, deploy).
            if (response.status >= 500) {
                return { kind:"retry", reason:`HTTP ${response.status}` };
            }

            // Any other 4xx: OUR request is wrong (bad API key, invalid or too-large payload).
            // Sending it again can't fix it.
            return { kind:"drop", status:response.status };

        } catch (error) {
            // We get here when there was NO HTTP response at all: server down,
            // connection refused, DNS failure, or our timeout fired.
            // There's no status code to report. And it IS worth retrying:
            // a restarting server is usually back within seconds.
            return { kind:"retry", reason:describeNetworkError(error) };
        }
    }
}
