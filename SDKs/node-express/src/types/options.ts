import type { RequestHandler } from "express";

export interface DevTraceOptions {
    /** API key from the DevTrace dashboard. Required. */
    apiKey: string;
    /** Ingestion URL. Defaults to the DevTrace ingestion endpoint. */
    endpoint?: string;
    /** Name of this service as shown in the dashboard, e.g. "orders-api". */
    serviceName?: string;
    /** Defaults to `process.env.NODE_ENV`, then "development". */
    environment?: string;
    batchSize?:number;
    flushIntervalMs?:number;
    maxQueueSize?:number;
    maxRetries?:number;
    timeoutMs?:number;
    retryBaseDelayMs?:number;
}

/** Options after validation and defaults have been applied. */
export interface ResolvedDevTraceOptions {
    apiKey: string;
    endpoint: string;
    serviceName: string | null;
    environment: string;
    batchSize:number;
    flushIntervalMs:number;
    maxQueueSize:number;
    maxRetries:number;
    timeoutMs:number;
    retryBaseDelayMs:number;
}

/**
 * What devTrace() returns: a normal Express middleware that also carries the
 * SDK's lifecycle methods. Functions are objects in JavaScript, so they can
 * hold properties — that's how `app.use(tracer)` and `tracer.shutdown()` both
 * work on the same value.
 */
export type DevTraceMiddleware = RequestHandler & {
    /** Send everything queued right now. Resolves once the queue is empty. */
    flush(): Promise<void>;
    /**
     * Stop accepting events, send the last batch, then stop the timer.
     * Call it from your own SIGTERM/SIGINT handler before exiting.
     * Resolves after at most `timeoutMs` (default 5000).
     */
    shutdown(timeoutMs?: number): Promise<void>;
};
