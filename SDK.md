# DevTrace Node/Express SDK

Architecture and request lifecycle for `@devtrace/node-express`.

The SDK observes every HTTP request, turns it into one `MonitoringEvent`, buffers
those events in memory, and ships them to the DevTrace ingestion endpoint in
batches. **Nothing it does is allowed to slow down, break, or crash the host app.**

- Runtime: Node.js >= 18 (`fetch`, `AbortSignal.timeout`)
- Peer: `express` 4 or 5
- Entry point: `devTrace(options)` → an Express middleware with lifecycle methods

---

## 1. Package layout

```
SDKs/node-express/src/
├─ index.ts                     devTrace(): resolve options, build transport, wire middleware
├─ config/defaults.ts           SDK name/version, schema version, every default + hard caps
├─ types/
│  ├─ options.ts                DevTraceOptions (input), ResolvedDevTraceOptions, DevTraceMiddleware
│  └─ monitoring-event.ts       the event contract (schema_version 1), shared by all SDKs
├─ middleware/
│  └─ devtrace.middleware.ts    the RequestHandler: capture on entry, harvest on close
├─ instrumentation/
│  ├─ request.ts                RequestContext: id, start time, path, UA, size, matched route
│  ├─ response.ts               ResponseContext: duration, status, size, outcome
│  └─ error.ts                  devTraceErrorHandler + error serialization
├─ event/
│  └─ build-event.ts            RequestContext + ResponseContext → MonitoringEvent
└─ transport/
   ├─ event-queue.ts            bounded FIFO, drop-oldest
   └─ transport.ts              batching, timer, single-flight flush, retries, shutdown
```

Data flows in one direction only: `middleware → buildEvent → Transport.enqueue → EventQueue → HTTP`.

---

## 2. Quick start

```ts
import express from "express";
import { devTrace, devTraceErrorHandler } from "@devtrace/node-express";

const app = express();

const tracer = devTrace({
  apiKey: process.env.DEVTRACE_API_KEY!,
  serviceName: "orders-api",
});

app.use(tracer);           // before your routes
app.get("/health", (_req, res) => res.json({ ok: true }));

// after your routes, before your own error handlers
app.use(devTraceErrorHandler());
app.use((err, _req, res, _next) => res.status(500).json({ error: "boom" }));

// the SDK never installs signal handlers itself — you decide when to stop
process.on("SIGTERM", async () => {
  await tracer.shutdown();   // send what's left, at most 5s
  process.exit(0);
});
```

`devTrace()` returns a normal `RequestHandler`, so `app.use(tracer)` is all Express
needs. The same function also carries `flush()` and `shutdown()`.

---

## 3. Startup (once per process)

```
app.use(tracer)
        │
        ▼
devTrace(options)
  ├─ resolveOptions(options)   validate + apply defaults → ResolvedDevTraceOptions
  ├─ new Transport({...})      ONE EventQueue + ONE setInterval(flushIntervalMs)
  └─ createDevTraceMiddleware(resolved, event => transport.enqueue(event))
```

One transport exists for the whole app, because `devTrace()` runs once at mount
time. Creating a transport inside the middleware would give every request its own
queue and its own interval timer — batching would never fill, and every request
would leak a timer.

The reporter is passed as `(event) => transport.enqueue(event)`, not
`transport.enqueue`. A bare method reference loses its receiver, so `this` inside
`enqueue` would be `undefined`.

---

## 4. Request lifecycle

### Phase 1 — request enters

`createDevTraceMiddleware` runs for every request, before routing:

1. **`captureRequest(req)`** builds a `RequestContext`:

   | Field | Source |
   |---|---|
   | `requestId` | incoming `x-request-id` if it matches `/^[A-Za-z0-9._:-]{1,128}$/`, else `randomUUID()` |
   | `startTime` | `process.hrtime.bigint()` (monotonic — immune to clock changes) |
   | `timestamp` | `new Date().toISOString()` |
   | `method` | `req.method` |
   | `path` | `req.originalUrl` split on `?` — the only path Express never rewrites |
   | `userAgent` | `user-agent` header, or `null` |
   | `sizeBytes` | `content-length` parsed to a non-negative int, or `null` |
   | `matchedRoute` | filled later, see below |

2. **`trackMatchedRoute(req)`** replaces `req.route` with a getter/setter pair.
   Express assigns `req.route` the moment a route matches; the setter fires at that
   exact moment and records `baseUrl + route.path` (e.g. `/api/users/:id`). This is
   the only time `baseUrl` still holds the full mount prefix — Express resets it
   when an error propagates out of a router.

3. **`res.setHeader("x-request-id", requestId)`** so the client can correlate.

4. **`res.once("close", ...)`** registers the harvest. `close` fires on both a clean
   finish and a dropped connection, unlike `finish`, so one listener covers both.

5. **`next()`** — the SDK is out of the way.

### Phase 2 — response closes

When `close` fires:

1. **`captureResponse`** computes:

   | Field | Rule |
   |---|---|
   | `durationMs` | `hrtime` delta in ms, 2 decimals |
   | `outcome` | `"error"` if the error handler stashed one; else `"completed"` if `res.writableFinished`; else `"aborted"` |
   | `statusCode` | `res.statusCode` **only if `headersSent`**, else `null` (before headers it is still the default `200`, which would be wrong) |
   | `sizeBytes` | response `content-length` if headers were sent, else `null` |
   | `route` | `context.matchedRoute`, `null` for 404s and unmatched paths |

2. **`buildEvent`** assembles the full `MonitoringEvent` (section 6).

3. **`report(event)`** → `transport.enqueue(event)`.

Both phases are wrapped in `try/catch` that only calls `console.warn`. An SDK
failure can never reach the route, the app's error handler, or the client.

**The user's request never waits on the SDK.** The event is built after the
response has already been sent; no network I/O happens on the request path.

### Error capture

`devTraceErrorHandler()` must be registered **after** routes and **before** your
own error middleware. It stores the error on the request under
`Symbol.for("devtrace.error")` and calls `next(err)` unchanged — it never swallows
or rewrites the error. `outcome` becomes `"error"` and the `error` block is filled
with `name`, `message`, and `stack` (truncated to 4000 chars). Non-`Error` throws
are recorded as `{ name: "NonError", message: String(value) }`.

---

## 5. The queue

`EventQueue` is a bounded FIFO over a plain array: `push`, `take(n)`, `size`,
`droppedCount`. No timers, no async, no I/O.

```
enqueue(event)
   ├─ transport closed?      → ignore (shutdown in progress)
   ├─ size >= maxQueueSize?  → shift() the OLDEST event, droppedCount++
   ├─ push(event)
   └─ size >= batchSize?     → void flush(false)  (full batches only)
```

`enqueue` is synchronous and costs microseconds, so it cannot block or throw.

### Flush triggers

| Trigger | Condition | Sends |
|---|---|---|
| Size | `enqueue` sees at least `batchSize` events waiting | **full batches only** — the tail waits for the timer |
| Time | `setInterval` every `flushIntervalMs` — `.unref()`'d so it never keeps the process alive | everything waiting |
| Manual | `tracer.flush()` | everything waiting |
| Shutdown | `tracer.shutdown()` | everything waiting, within the deadline |

---

## 6. Event contract (`schema_version: 1`)

Shared by every DevTrace SDK. Field names are `snake_case`; bump
`schema_version` on any breaking change.

```jsonc
{
  "schema_version": 1,
  "event_id": "uuid",                  // dedupe key on ingestion
  "request_id": "uuid or client id",   // correlation
  "timestamp": "2026-11-27T10:00:00.000Z",  // request start
  "sdk":      { "name": "node-express", "version": "1.0.0", "language": "node" },
  "service":  { "name": "orders-api", "environment": "production" },
  "host":     { "hostname": "...", "pid": 1234, "runtime_version": "v22.22.3" },
  "request":  {
    "method": "GET",
    "path": "/api/users/42",           // no query string
    "route": "/api/users/:id",         // null when nothing matched
    "user_agent": "...",               // null when absent
    "size_bytes": 0                    // content-length, null when absent
  },
  "response": {
    "status_code": 200,                // null if the connection died before headers
    "duration_ms": 12.34,
    "size_bytes": 512                  // null for chunked responses
  },
  "outcome": "completed",              // completed | aborted | error
  "error": null                        // or { name, message, stack? }
}
```

Reserved fields (`request.query`, `request.headers`, `request.ip`,
`request.body`, `response.headers`) are part of the contract but not populated
yet; they arrive with header/body capture and redaction.

---

## 7. Transport

### Batching

```
flush(all = true)
  ├─ all === true  → force = true          (upgrade an in-flight drain)
  ├─ already flushing? → return the SAME promise   (single-flight)
  └─ else → flushing = drain().finally(() => { flushing = null; force = false })

drain()
  while (force ? queue.size > 0 : queue.size >= batchSize):
      batch = queue.take(batchSize)    // removed from the queue here
      inFlight = batch.length
      await sendWithRetry(batch)       // batches run strictly one after another
      inFlight = 0
```

Single-flight means a burst of 200 requests cannot fire overlapping POSTs.

The loop condition is the important part. `enqueue` calls `flush(false)`, so the
size trigger only sends **full** batches: once the queue drops below `batchSize`,
`drain` stops and leaves the tail to the timer. If it looped while `size > 0`
instead, a steady trickle of requests would be sent as one POST per event — each
POST finishes before the next `batchSize` events accumulate, so the loop would
never let the queue fill again.

The timer, `flush()` and `shutdown()` pass `all = true`, which sets `force` and
sends everything, partial last batch included. A forced flush that arrives while
a size-triggered drain is running upgrades that drain rather than returning early,
so shutdown can never leave events behind.

### One attempt (`send`)

```
POST https://devtrace-api.alialhsn.dev/api/v1/ingest
Authorization: Bearer <apiKey>
Content-Type: application/json
User-Agent: devtrace-node-express/1.0.0

{ "events": [ ... ] }
```

The ingestion URL is fixed to `DEFAULT_ENDPOINT` in `src/config/defaults.ts`; it is
not configurable through `devTrace()`. Timeout via `AbortSignal.timeout(timeoutMs)`.
The response body is always read (`response.text()`) so sockets aren't held open
until GC. `send` never logs and never throws — it only classifies the outcome.

### Result classification

| Result | Cases | Action |
|---|---|---|
| `ok` | 2xx | batch delivered |
| `retry` | 429, any 5xx, network error, timeout | back off and try again |
| `drop` | other 4xx (400, 401, 403, 413, 422, …) | warn once, discard the batch |

The split is deliberate: a 4xx means *our* request is wrong, so resending it would
fail identically; a 5xx or a dead socket is usually temporary.

### Backoff

```
retryDelay(attempt, retryAfterMs):
  retryAfterMs ?? (retryBaseDelayMs * 2^attempt * jitter(1.0–1.5))
  capped at MAX_RETRY_DELAY_MS (30s, not configurable)
```

- A server `Retry-After` header (seconds **or** HTTP-date) replaces the computed
  backoff rather than multiplying it — the server knows its own load.
- Jitter spreads out retries so thousands of apps restarting together don't hit the
  server in lockstep.
- `maxRetries` counts retries *after* the first try: `3` → at most 4 attempts.
- Every attempt is awaited inside the loop, and the loop returns the moment one
  succeeds — no duplicate deliveries.

### Failure messages

```
[DevTrace] ingestion rejected the batch (HTTP 401); dropped 50 events
[DevTrace] gave up after 4 attempts (last error: ECONNREFUSED); dropped 50 events
[DevTrace] shutdown timed out after 5000ms; 12 events may not have been sent
```

Network reasons are unwrapped from `error.cause.code`, because `fetch` only ever
reports `"fetch failed"`. A `TimeoutError` becomes `"request timed out"`.

---

## 8. Shutdown

```ts
await tracer.shutdown();      // default 5000 ms
await tracer.shutdown(1000);  // custom deadline
```

1. `closed = true` — `enqueue` ignores late events, so requests still finishing
   cannot restart flushes after the final one.
2. `clearInterval(timer)` — the periodic flush stops; no timer is left behind.
3. `Promise.race([flush(), sleep(timeoutMs)])` — if ingestion is down and the
   transport is mid-retry, shutdown still returns on time instead of hanging the
   process. On timeout it warns with `queue.size + inFlight` unsent events.

Safe to call more than once: the second call is a no-op.

**The SDK never registers `SIGTERM`/`SIGINT` handlers.** Doing so would change how
the host app shuts down. The app owns its shutdown sequence and calls `shutdown()`.

---

## 9. Public API

```ts
devTrace(options: DevTraceOptions): DevTraceMiddleware

devTraceErrorHandler(): ErrorRequestHandler
```

```ts
type DevTraceMiddleware = RequestHandler & {
  flush(): Promise<void>;
  shutdown(timeoutMs?: number): Promise<void>;
};
```

`flush()` sends everything queued right now (useful in tests). `shutdown()` is for
process exit.

---

## 10. Configuration

| Option | Default | Valid range | Notes |
|---|---|---|---|
| `apiKey` | — | required, non-empty | sent as `Authorization: Bearer` |
| `serviceName` | `null` | any string | shown in the dashboard |
| `environment` | `process.env.NODE_ENV` → `"development"` | any string | |
| `batchSize` | `50` | 1–1000 | events per POST; flush when reached |
| `flushIntervalMs` | `5000` | 1–60000 | timer flush for quiet apps |
| `maxQueueSize` | `1000` | 1–1000 | overflow drops the **oldest** |
| `timeoutMs` | `5000` | 1–60000 | per HTTP request |
| `maxRetries` | `3` | 0–10 | retries after the first try |
| `retryBaseDelayMs` | `1000` | 1–60000 | first backoff; doubles per retry |

The ingestion URL is fixed to the hosted endpoint
(`https://devtrace-api.alialhsn.dev/api/v1/ingest`) in `src/config/defaults.ts`;
`endpoint` is not an accepted option.

Invalid input throws from `devTrace()` at startup, never per request. An empty
`apiKey` or an out-of-range number fails immediately and loudly, which is what you
want at boot.

---

## 11. Guarantees and non-guarantees

**Guaranteed**

- The SDK never throws into the app, never alters the response, never delays a request.
- SDK timers and pending retries are `.unref()`'d — they never keep the process alive.
- A request id is always returned to the client in `x-request-id`.
- At most one flush runs at a time; each batch is delivered at most once per attempt loop.
- Memory is bounded by `maxQueueSize` regardless of traffic or outages.

**Not guaranteed**

- **No delivery guarantee.** Events live in memory only. A crash, `SIGKILL`, or a
  shutdown that exceeds its deadline loses whatever was queued.
- **No disk spooling / no retry across restarts.**
- **A retrying batch stalls the pipeline.** With the default `maxRetries: 3` and
  `retryBaseDelayMs: 1000`, `drain` can block for roughly 10s per failing batch
  (longer with jitter, a server `Retry-After`, or a raised `retryBaseDelayMs`).
  Meanwhile the queue fills and drops the oldest events. The cap protects memory,
  not data.
- **Queue overflow is silent.** `droppedCount` is tracked but nothing reads it yet.
- **No request bodies, query strings, headers, or IPs are captured yet** — those
  contract fields are reserved for a later release with redaction.

---

## 12. Testing the SDK

- `retryBaseDelayMs: 10` makes backoff tests fast; the cap and jitter still apply.
- Prefer `flush()` over waiting on `flushIntervalMs`.
- Always `await tracer.shutdown()` (or `flush()`) before asserting, and before the
  test process exits, or queued events are simply lost.
- `EventQueue` is pure and synchronous — unit-test it without timers.
- Transport tests replace `globalThis.fetch` to redirect `DEFAULT_ENDPOINT` to a
  local stub server, while asserting the transport targeted `DEFAULT_ENDPOINT`.
  Use fake timers for the interval and backoff paths.
