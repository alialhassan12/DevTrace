import { DEFAULT_SHUTDOWN_TIMEOUT_MS, MAX_RETRY_DELAY_MS, SDK_NAME, SDK_VERSION } from "../config/defaults.js";
import type { MonitoringEvent } from "../types/monitoring-event.js";
import type { ResolvedDevTraceOptions } from "../types/options.js";
import { EventQueue } from "./event-queue.js";

/**
 * The transport only needs the delivery-related settings, never the ones used
 * to build an event (serviceName, environment). Deriving them from
 * ResolvedDevTraceOptions means adding an option can't silently leave the
 * transport out of sync.
 */
export type TransportConfig = Pick<
    ResolvedDevTraceOptions,
    | "endpoint"
    | "apiKey"
    | "batchSize"
    | "flushIntervalMs"
    | "maxQueueSize"
    | "timeoutMs"
    | "maxRetries"
    | "retryBaseDelayMs"
>;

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

    // True once shutdown() has been called. From then on we take no new work,
    // so requests still finishing during shutdown can't restart flushes.
    private closed = false;

    // Events currently in a batch being sent (already removed from the queue).
    private inFlight = 0;

    // True while the running drain must empty the queue completely. Set by
    // flush(true) (timer, manual flush, shutdown) and read on every loop
    // iteration, so a forced flush can upgrade a size-triggered drain that is
    // already in progress.
    private force = false;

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
        // Shutting down: ignore late events instead of starting a new flush
        // after the final one has already been sent.
        if(this.closed) return;

        this.queue.push(event);

        // A full batch is waiting, so send now instead of waiting for the timer.
        // `false` = full batches only: the tail of a burst stays queued for the
        // timer instead of being sent as a chain of one-event requests.
        // `void` = start it, don't wait. The user's request continues immediately.
        if(this.queue.size >= this.config.batchSize){
            void this.flush(false);
        }

    }

    /**
     * "Send what's waiting, now."
     *
     * `all = false` (size trigger): send only FULL batches. A partial batch is
     *   left in the queue for the timer. Without this, a steady trickle where
     *   each POST finishes before the next `batchSize` events arrive would be
     *   sent one event per request: the loop would keep finding "something"
     *   waiting and the queue would never fill up again.
     *
     * `all = true` (timer, manual flush, shutdown): send everything, including
     *   a partial last batch.
     *
     * Only one drain runs at a time. A forced flush that arrives while a
     * size-triggered drain is running UPGRADES it via `force` instead of
     * returning early, so shutdown can't leave events behind.
     */
    flush(all = true):Promise<void>{
        if(all){
            this.force=true;
        }

        if(this.flushing){
            return this.flushing;
        }

        // No flush running: start one, and remember it in `flushing`.
        // .finally() runs when it ends (success OR failure) and clears
        // `flushing`, so the next flush() call is allowed to start a new one.
        this.flushing=this.drain().finally(()=>{
            this.flushing=null;
            this.force=false;
        });

        return this.flushing;
    }

    /**
     * Stop the SDK and send whatever is still queued. Call this from the app's
     * own SIGTERM/SIGINT handler before exiting.
     *
     * The SDK deliberately does NOT add a signal listener itself: that would
     * change how the host app shuts down. The app decides when to stop.
     *
     * Steps:
     *  1. closed = true  → late events from in-flight requests are ignored, so
     *     nothing can restart a flush after this one.
     *  2. clearInterval → the periodic flush stops; no timer left behind.
     *  3. race the final flush against a deadline → if Laravel is down and we're
     *     in the middle of retrying, shutdown still returns on time instead of
     *     hanging the user's process.
     *
     * Safe to call more than once: the second call is a no-op.
     */
    async shutdown(timeoutMs:number = DEFAULT_SHUTDOWN_TIMEOUT_MS):Promise<void>{
        if(this.closed) return;
        this.closed = true;

        clearInterval(this.timer);

        // `true` = the flush finished, `false` = the deadline won.
        // The losing sleep() is unref'd, so it can't keep the process alive.
        const flushed = await Promise.race([
            this.flush().then(() => true),
            sleep(timeoutMs).then(() => false),
        ]);

        if(!flushed){
            const unsent = this.queue.size + this.inFlight;
            console.warn(
                `[DevTrace] shutdown timed out after ${timeoutMs}ms; ${unsent} events may not have been sent`
            );
        }
    }

    /**
     * Keep sending batches while the current mode says there is work.
     *
     * Full batches only unless forced:
     * - size trigger: stop as soon as fewer than `batchSize` are waiting, so
     *   the timer gets to flush the tail as one batch instead of one event
     *   per request.
     * - forced (timer, manual flush, shutdown): stop only when empty.
     *
     * Batches go one after another (await), never in parallel.
     * While a batch is retrying, new events wait in the queue (its cap protects memory).
     */
    private async drain():Promise<void>{
        while(this.force ? this.queue.size>0 : this.queue.size>=this.config.batchSize){
            const batch=this.queue.take(this.config.batchSize);

            // Taken out of the queue but not delivered yet. shutdown() needs
            // this to report how much is really unsent.
            this.inFlight = batch.length;
            try {
                await this.sendWithRetry(batch);
            } finally {
                this.inFlight = 0;
            }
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
