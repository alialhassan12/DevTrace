# DevTrace

Request monitoring for Node.js and Express applications. Add one middleware, and
every HTTP request your service handles becomes a structured event you can
inspect in a live dashboard: latency, status codes, errors, throughput, and the
slowest routes and requests.

DevTrace is a monorepo with three parts:

- **SDK** - `@devtrace/node-express`, an Express middleware that captures one
  event per request and ships batches to DevTrace.
- **API** - a Laravel JSON API that authenticates projects by API key, queues
  ingestion, stores events in PostgreSQL, and serves workspace analytics.
- **Dashboard** - a Next.js console for exploring projects across `development`
  and `production` environments.

---

## Features

- **One structured event per request** - method, route template, path, status
  code, duration, sizes, SDK/host metadata, outcome (`completed`, `aborted`,
  `error`), and captured errors with stack traces.
- **Non-blocking delivery** - events are queued after the response closes and
  sent in batches of up to 50, or every 5 seconds. Retries handle `429`, `5xx`,
  and network failures with exponential backoff and jitter, capped at 30s.
- **Safe by default** - SDK work is wrapped so it never throws into your app;
  timers are `unref()`ed so they never keep the process alive.
- **Project API keys** - keys look like `dt_live_<prefix>.<secret>`; only the
  prefix and a SHA-256 hash are stored. Keys are shown in full exactly once.
- **Async, idempotent ingestion** - the API validates batches of 1-1000 events,
  queues them on a dedicated `ingest` queue, and inserts with `insertOrIgnore`
  on `(project_id, event_id)`.
- **Per-environment dashboards** - switch between `development` and
  `production` traffic per project.
- **Overview** - requests, error rate, p50/p95/p99 latency, throughput, slowest
  routes, recent errors, and recent requests.
- **Requests** - filterable paginated log (method, status class, outcome,
  route) with a full event detail sheet.
- **Routes** - per-route aggregates with sorting, search, and summary cards.
- **Errors** - failed requests and thrown errors with stack traces.
- **Performance** - latency summary, p50/p95/p99 trend chart, duration
  distribution histogram, and the 20 slowest requests.
- **Settings** - project details, API key regeneration with confirmation, and
  project deletion.
- **Auth** - email/password plus Google and GitHub OAuth (Laravel Socialite,
  stateless, verified-email and account-conflict checks).

---

## Architecture

```mermaid
flowchart LR
    subgraph Host["Host app (Node/Express)"]
        A[Request] --> B[devTrace middleware]
        B --> C[Handler]
        C --> D[Response closes]
        D --> E[Build event]
        E --> F[In-memory queue]
        F --> G[Batched transport<br/>retry + backoff]
    end

    G -->|"POST /api/v1/ingest<br/>Bearer dt_live_..."| H[IngestionGuard]
    H --> I[IngestionController]
    I -->|202 Accepted| G
    I --> J[(ingest queue)]
    J --> K[ProcessIngestionBatch]
    K --> L[(PostgreSQL)]

    subgraph Dashboard["Next.js dashboard"]
        M[Screens] --> N[TanStack Query hooks]
        N --> O[Axios services]
        O -->|Bearer Sanctum token| P[Workspace API]
        P --> L
    end
```

A full description of the data model, ingestion pipeline, API contract, SDK
internals, frontend architecture, and known limitations lives in
[`docs/design_doc.md`](docs/design_doc.md). The SDK has additional notes in
[`SDK.md`](SDK.md).

---

## Repository layout

```
DevTrace/
├── docs/design_doc.md           # full project design document
├── SDK.md                       # SDK architecture notes
├── SDKs/node-express/           # @devtrace/node-express (TypeScript)
└── Platform/
    ├── backend/                 # Laravel 13 API (PHP 8.3+)
    └── frontend/                # Next.js 16 dashboard (React 19, Tailwind v4)
```

---

## Tech stack

| Layer | Stack |
| --- | --- |
| SDK | TypeScript, Node.js >= 18, Express 4/5, `tsdown`, Vitest |
| Backend | Laravel 13, PHP 8.3+, PostgreSQL, Sanctum, Socialite, Redis/queue |
| Frontend | Next.js 16.5 (App Router), React 19, TanStack Query v5, Axios, Tailwind CSS v4, shadcn/Radix, Recharts, react-hook-form + zod |

---

## Quick start

### Prerequisites

- PHP 8.3+ and Composer
- PostgreSQL (required by the analytics queries)
- A queue worker - Redis is used locally, but any Laravel queue backend works
- Node.js 20.9+ for the dashboard (Next.js 16 requirement) and Node.js 18+ for
  the SDK

### 1. Backend API

```sh
cd Platform/backend

composer install
cp .env.example .env
php artisan key:generate
```

Configure `.env`:

```dotenv
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3001

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=devtrace
DB_USERNAME=your_user
DB_PASSWORD=your_password

QUEUE_CONNECTION=redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

Then run the migrations and start the API and a queue worker:

```sh
php artisan migrate
php artisan serve --port=8000

# in a second terminal - ingestion jobs run on the "ingest" queue
php artisan queue:work --queue=ingest,default
```

The queue worker is required: ingestion returns `202` immediately and stores
events asynchronously.

For Google/GitHub sign-in, also set `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GITHUB_CLIENT_ID`,
`GITHUB_CLIENT_SECRET`, and `GITHUB_REDIRECT_URI`. See the design document for
the OAuth callback flow and a required `frontend_url` config note.

### 2. Dashboard

```sh
cd Platform/frontend

npm install
```

Create `Platform/frontend/.env`:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Start the dev server:

```sh
npm run dev -- --port 3001
```

Open [http://localhost:3001](http://localhost:3001). The backend CORS config
already allows `localhost` and `127.0.0.1` on ports 3000 and 3001.

### 3. SDK

```sh
cd SDKs/node-express

npm install
npm run typecheck
npm test
npm run build
```

The default ingestion endpoint in the SDK currently points at
`http://localhost:8000/api/v1/ingest`. Pass `endpoint` explicitly to target a
different API.

---

## Using the SDK

```ts
import express from "express";
import { devTrace, devTraceErrorHandler } from "@devtrace/node-express";

const app = express();

const tracer = devTrace({
  apiKey: process.env.DEVTRACE_API_KEY!,
  endpoint: "http://localhost:8000/api/v1/ingest",
  serviceName: "orders-api",
  environment: process.env.NODE_ENV, // defaults to NODE_ENV, then "development"
});

app.use(tracer);

app.get("/orders/:id", (_req, res) => {
  res.json({ id: "42", status: "shipped" });
});

// Register after your routes so thrown errors are captured on their events.
app.use(devTraceErrorHandler());

const server = app.listen(3000);

// Flush the final batch before the process exits.
process.on("SIGTERM", async () => {
  await tracer.shutdown();
  server.close();
});
```

`devTrace()` returns the Express middleware with two lifecycle methods:

- `await tracer.flush()` - send everything queued right now.
- `await tracer.shutdown(timeoutMs?)` - stop accepting events, flush whatever
  remains within the deadline (default 5000 ms), and stop the timer.

### Options

| Option | Default | Notes |
| --- | --- | --- |
| `apiKey` | required | Project API key (`dt_live_<prefix>.<secret>`) |
| `endpoint` | `http://localhost:8000/api/v1/ingest` | Ingestion URL |
| `serviceName` | `null` | Stored in `service.name` |
| `environment` | `NODE_ENV`, then `development` | Stored in `service.environment` |
| `batchSize` | `50` | 1-1000; a full batch flushes immediately |
| `flushIntervalMs` | `5000` | Periodic full flush |
| `maxQueueSize` | `1000` | Oldest event dropped when the queue is full |
| `maxRetries` | `3` | Up to 4 attempts per batch |
| `timeoutMs` | `5000` | Per-request timeout and default shutdown deadline |
| `retryBaseDelayMs` | `1000` | Exponential backoff base |

Delivery is best-effort and kept in memory: if the API is unreachable long
enough for retries to run out, those events are dropped with a warning. Call
`shutdown()` from your signal handler to avoid losing the tail of the queue.

---

## API overview

All endpoints are under `/api`. Browser-facing endpoints use Sanctum bearer
tokens; ingestion uses a project API key.

| Area | Endpoints |
| --- | --- |
| Ingestion | `POST /v1/ingest` (Bearer project API key) |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| OAuth | `GET /auth/{google\|github}/redirect`, `GET /auth/{google\|github}/callback` |
| Projects | `GET /projects`, `POST /projects` |
| Overview | `GET /workspace/{projectId}/overview` |
| Requests | `GET /workspace/{projectId}/requests`, `GET /workspace/{projectId}/requests/{eventId}` |
| Routes | `GET /workspace/{projectId}/routes`, `GET /workspace/{projectId}/routes/summary` |
| Errors | `GET /workspace/{projectId}/errors`, `GET /workspace/{projectId}/errors/{eventId}` |
| Performance | `GET /workspace/{projectId}/performance/summary`, `/trend`, `/distribution`, `/slowest-requests` |
| Settings | `GET /workspace/{projectId}/settings`, `PUT .../settings/update-name`, `PUT .../settings/api-key/regenerate`, `DELETE .../settings/project/delete` |

Workspace endpoints require `environment=production|development` and accept an
optional `range=1h|24h|7d|30d` (default `24h`). Every workspace query is scoped
to projects owned by the authenticated user. See
[`docs/design_doc.md`](docs/design_doc.md) for parameters, response shapes, and
metric definitions.

---

## Console screens

Once signed in, create a project in `/console`. The plaintext API key is shown
once; copy it into your service's `devTrace({ apiKey })` config. Every project
workspace contains:

- **Overview** - range KPIs, slowest routes, recent errors, recent requests,
  and a first-run setup card when no events have arrived.
- **Requests** - filter by method, status class, outcome, or route; open any
  row for the full event.
- **Routes** - aggregated route performance with sortable columns and summary
  cards for slowest route and highest error rate.
- **Errors** - errors and 5xx responses with search and stack traces.
- **Performance** - latency summary, trend chart, distribution histogram, and
  slowest requests.
- **Settings** - project name, slug and creation date, API key prefix and
  regeneration, and a guarded project deletion flow.

Use the sidebar selectors to switch projects or between `development` and
`production`; the environment is carried in the URL.

---

## Tests and checks

```sh
# SDK
cd SDKs/node-express && npm run typecheck && npm test

# Backend
cd Platform/backend && php artisan test

# Frontend
cd Platform/frontend && npm run lint && npm run build
```

The SDK transport suite covers batching, retry classification, `Retry-After`
handling, backoff caps, and shutdown behavior. End-to-end verification of
ingestion, OAuth, and the console screens is still being expanded; the current
coverage is described in the design document.

---

## Roadmap and known gaps

Tracked in detail in [`docs/design_doc.md`](docs/design_doc.md), section 12:

- Wire the rename UI in Settings General (the API endpoint and hook already
  exist).
- Fix the OAuth frontend-origin config key and verify real Google/GitHub
  callbacks end to end.
- Publish `@devtrace/node-express` to npm and point its default endpoint at a
  production ingestion URL.
- Add automated backend feature tests and a committed Playwright suite for the
  dashboard.
- Add retention/partitioning and environment-aligned indexes on
  `monitoring_events`.
- Capture additional context in the SDK (bodies, headers, queries, client IP)
  while keeping the current privacy defaults.

---

## License

No root license file has been added yet. The SDK package declares `MIT` in
[`SDKs/node-express/package.json`](SDKs/node-express/package.json).
