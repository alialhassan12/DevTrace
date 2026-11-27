import { createDevTraceMiddleware } from "./middleware/devtrace.middleware.js";
import { Transport } from "./transport/transport.js";
import type { DevTraceMiddleware, DevTraceOptions, ResolvedDevTraceOptions } from "./types/options.js";
import { DEFAULT_BATCH_SIZE, DEFAULT_ENDPOINT, DEFAULT_FLUSH_INTERVAL_MS, DEFAULT_MAX_QUEUE_SIZE, DEFAULT_MAX_RETRIES, DEFAULT_RETRY_BASE_DELAY_MS, DEFAULT_TIMEOUT_MS, SDK_VERSION } from "./config/defaults.js";

export { SDK_VERSION };
export { devTraceErrorHandler } from "./instrumentation/error.js";

const resolveOptions = (options: DevTraceOptions): ResolvedDevTraceOptions => {
    if (!options || typeof options.apiKey !== "string" || options.apiKey.trim() === "") {
        throw new Error("[DevTrace] apiKey is required");
    }

    const endpoint = options.endpoint ?? DEFAULT_ENDPOINT;
    try {
        new URL(endpoint);
    } catch {
        throw new Error(`[DevTrace] endpoint is not a valid URL: ${endpoint}`);
    }

    if (options.batchSize && (options.batchSize <= 0 || options.batchSize > 1000)) {
        throw new Error(`[DevTrace] batchSize must be between 1 and 1000`);
    }

    if (options.flushIntervalMs && (options.flushIntervalMs <= 0 || options.flushIntervalMs > 60000)) {
        throw new Error(`[DevTrace] flushIntervalMs must be between 1 and 60000`);
    }

    if (options.maxQueueSize && (options.maxQueueSize <= 0 || options.maxQueueSize > 1000)) {
        throw new Error(`[DevTrace] maxQueueSize must be between 1 and 1000`);
    }

    if (options.maxRetries && (options.maxRetries < 0 || options.maxRetries > 10)) {
        throw new Error(`[DevTrace] maxRetries must be between 0 and 10`);
    }

    if (options.timeoutMs && (options.timeoutMs <= 0 || options.timeoutMs > 60000)) {
        throw new Error(`[DevTrace] timeoutMs must be between 1 and 60000`);
    }

    if (options.retryBaseDelayMs && (options.retryBaseDelayMs <= 0 || options.retryBaseDelayMs > 60000)) {
        throw new Error(`[DevTrace] retryBaseDelayMs must be between 1 and 60000`);
    }

    return {
        apiKey: options.apiKey,
        endpoint,
        serviceName: options.serviceName ?? null,
        environment: options.environment ?? process.env.NODE_ENV ?? "development",
        batchSize: options.batchSize ?? DEFAULT_BATCH_SIZE,
        flushIntervalMs: options.flushIntervalMs ?? DEFAULT_FLUSH_INTERVAL_MS,
        maxQueueSize: options.maxQueueSize ?? DEFAULT_MAX_QUEUE_SIZE,
        maxRetries: options.maxRetries ?? DEFAULT_MAX_RETRIES,
        timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        retryBaseDelayMs: options.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS,
    };
};

export const devTrace = (options: DevTraceOptions): DevTraceMiddleware => {
    const resolved = resolveOptions(options);

    // ONE transport for the whole app. devTrace() runs once, at app.use(...);
    // the middleware it returns runs on every request. Creating the transport
    // inside the middleware would give each request its own queue and its own
    // interval timer — no batching, and a timer leak per request.
    const transport = new Transport({
        endpoint: resolved.endpoint,
        apiKey: resolved.apiKey,
        batchSize: resolved.batchSize,
        flushIntervalMs: resolved.flushIntervalMs,
        maxQueueSize: resolved.maxQueueSize,
        timeoutMs: resolved.timeoutMs,
        maxRetries: resolved.maxRetries,
        retryBaseDelayMs: resolved.retryBaseDelayMs,
    });

    // The arrow function is required: `transport.enqueue` on its own would be
    // detached from `transport`, so `this` inside it would be undefined and
    // `this.queue` would crash. The arrow keeps the call bound to the object.
    const middleware = createDevTraceMiddleware(resolved, (event) => transport.enqueue(event));

    // Hand the lifecycle methods to the caller by attaching them to the
    // middleware function itself, so `app.use(tracer)` still works.
    return Object.assign(middleware, {
        flush: () => transport.flush(),
        shutdown: (timeoutMs?: number) => transport.shutdown(timeoutMs),
    });
};

export type { DevTraceMiddleware, DevTraceOptions };
export type { MonitoringEvent, RequestOutcome } from "./types/monitoring-event.js";
