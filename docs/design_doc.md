# DevTrace - Design Document

> Status: living document, updated after the Settings feature (commit `0ae30fc`).
> Scope: everything implemented in this repository today - the Node/Express SDK,
> the Laravel API, and the Next.js dashboard.

---

## 1. What DevTrace is

DevTrace is a request-monitoring platform for HTTP services. A small Node/Express
SDK observes every request handled by an application, turns it into one
structured `MonitoringEvent`, buffers the events in memory, and ships them in
batches to the DevTrace ingestion API. The API authenticates the project by API
key, validates the batch, and stores the events. A Next.js console then lets a
user inspect that traffic per project and per environment:

- **Overview** - KPIs, slowest routes, recent errors and recent requests.
- **Requests** - a filterable, paginated request log with a detail sheet.
- **Routes** - per-route aggregates (volume, error rate, p50/p95/p99, last seen).
- **Errors** - failed requests and thrown errors with stack traces.
- **Performance** - latency summary, trend chart, distribution histogram, and
  the slowest requests.
- **Settings** - project metadata, API key regeneration, and project deletion.

The product is intentionally organized around three levels:

```
User (Sanctum bearer token)
  └── Project (owns one API key, identified by slug)
        └── MonitoringEvent (one per observed request, tagged with environment)
```

---

## 2. Current status at a glance

| Area | Status | Notes |
| --- | --- | --- |
| Email/password auth | Implemented | Register, login, `/auth/me`, logout |
| Google / GitHub OAuth | Implemented | Stateless Socialite redirect + callback, account linking |
| Project management | Implemented | Create (returns plaintext key once) and paginated list |
| Ingestion endpoint | Implemented | `POST /api/v1/ingest`, API-key guard, async batch job |
| Node/Express SDK | Implemented | Middleware, event builder, queue, transport, retries, `flush`/`shutdown` |
| Console Overview | Implemented | KPIs, range tabs, slowest routes, recent errors/requests, empty state |
| Console Requests | Implemented | Filters, pagination, detail sheet |
| Console Routes | Implemented | Summary cards, sorting, search, method filter, pagination |
| Console Errors | Implemented | Filters, pagination, error detail sheet |
| Console Performance | Implemented | Summary, trend chart, distribution chart, slowest 20 |
| Console Settings | Implemented | General, API key, Danger zone |
| Environment switching | Implemented | `production` / `development` via `?environment=` |
| Public landing page | Implemented | Hero + dashboard demo, how it works, capabilities, FAQ, SDK install |
| Dark / light theme | Implemented | Token-based, persisted in `localStorage` (`devtrace-theme`) |
| Automated tests | Partial | SDK transport tests (`vitest`), backend PHPUnit scaffolding; console flows verified manually/with Playwright during development |

---

## 3. Repository layout

```
DevTrace/
├── docs/
│   └── design_doc.md              # this document
├── SDK.md                         # detailed SDK architecture notes
├── SDKs/
│   └── node-express/              # @devtrace/node-express (TypeScript)
│       ├── src/
│       │   ├── index.ts           # devTrace(): options, transport, middleware
│       │   ├── config/defaults.ts # SDK constants, defaults, hard caps
│       │   ├── types/             # options, MonitoringEvent contract
│       │   ├── middleware/        # Express middleware
│       │   ├── instrumentation/   # request, response, error capture
│       │   ├── event/build-event.ts
│       │   └── transport/         # EventQueue, Transport (retry/shutdown)
│       └── tests/transport.test.ts
├── Platform/
│   ├── backend/                   # Laravel 13 JSON API (PHP 8.3+)
│   │   ├── app/Http/Controllers/  # Auth, Ingestion, Project, Workspace/*
│   │   ├── app/Http/Middleware/   # IngestionGuard
│   │   ├── app/Jobs/              # ProcessIngestionBatch
│   │   ├── app/Models/            # User, Project, MonitoringEvent, LoginProvider
│   │   ├── database/migrations/   # schema
│   │   ├── config/                # cors, services, queue, database...
│   │   └── routes/api.php         # full API surface
│   └── frontend/                  # Next.js 16 App Router dashboard
│       ├── src/app/               # pages (landing, auth, console, workspace)
│       ├── src/screens/           # client screen components
│       ├── src/components/        # auth, console, workspace, landing, ui
│       ├── src/services/          # Axios service functions
│       ├── src/hooks/             # TanStack Query hooks and query keys
│       ├── src/types/             # shared response/domain types
│       ├── src/schemas/           # zod + react-hook-form schemas
│       ├── src/lib/               # axios instance, query client, formatters
│       └── src/providers/         # QueryProvider
└── .github/                       # CI configuration
```

---

## 4. System architecture

```mermaid
flowchart LR
    subgraph Host["Host application (Node/Express)"]
        A[Incoming request] --> B[devTrace middleware]
        B --> C[Route handler]
        C --> D[Response closes]
        D --> E[Build MonitoringEvent]
        E --> F[In-memory EventQueue]
        F --> G[Transport batching + retry]
    end

    G -->|"POST /api/v1/ingest<br/>Bearer dt_live_..."| H[IngestionGuard]
    H --> I[IngestionController validation]
    I -->|"202 Accepted"| G
    I --> J[(Queue: ingest)]
    J --> K[ProcessIngestionBatch]
    K --> L[(PostgreSQL<br/>monitoring_events)]

    subgraph Dashboard["Next.js console"]
        M[React screens] --> N[TanStack Query hooks]
        N --> O[Axios services]
        O -->|"Bearer Sanctum token"| P[Laravel workspace API]
        P --> L
        P --> Q[(users, projects, login_providers)]
    end

    subgraph Auth["Auth"]
        R[Register / Login] --> P
        S[OAuth redirect/callback] --> P
    end
```

### Request path, step by step

1. The host app installs the SDK as Express middleware (`app.use(devTrace({ apiKey }))`).
2. On request entry, the middleware creates a request context: request id,
   start timestamp, method, path, user agent, request size, and a hook that
   records the Express route template when the router matches it.
3. It attaches a `close` listener to the response and calls `next()` immediately.
   The host handler is never blocked or wrapped.
4. When the response closes, it computes duration, status, response size, route,
   and outcome (`completed`, `aborted`, or `error`), then builds the event and
   pushes it into the bounded in-memory queue.
5. The transport sends batches of up to 50 events, or flushes every 5 seconds.
6. `IngestionGuard` resolves the project from the API key prefix, verifies the
   SHA-256 hash of the full key, rejects inactive projects, and attaches the
   project to the request.
7. `IngestionController` validates the batch (1-1000 events) and dispatches
   `ProcessIngestionBatch` onto the `ingest` queue, returning `202` immediately
   so the SDK's HTTP call is short.
8. The job maps each event into a row, generating a UUIDv7 row id, converting
   `error` to JSON, and inserts in chunks of 500 with `insertOrIgnore`
   (idempotent on `(project_id, event_id)`).
9. The dashboard queries the workspace endpoints with a Sanctum bearer token;
   all workspace queries filter by `project_id`, `environment`, and a `range`
   window measured against `received_at`.

---

## 5. Data model

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ LOGIN_PROVIDERS : links
    USERS ||--o{ PERSONAL_ACCESS_TOKENS : has
    PROJECTS ||--o{ MONITORING_EVENTS : receives

    USERS {
        uuid id PK
        string name
        string email UK
        string password
        timestamp email_verified_at
        timestamps
    }
    LOGIN_PROVIDERS {
        uuid id PK
        uuid user_id FK
        string provider
        string provider_user_id
        timestamps
    }
    PROJECTS {
        uuid id PK
        uuid user_id FK
        string name
        string slug
        string api_key_hash UK
        string api_key_prefix UK
        boolean is_active
        timestamps
    }
    MONITORING_EVENTS {
        uuid id PK
        uuid project_id FK
        uuid event_id
        smallint schema_version
        timestamptz occurred_at
        timestamptz received_at
        text request_id
        text method
        text path
        text route
        smallint status_code
        double duration_ms
        bigint request_size_bytes
        bigint response_size_bytes
        text outcome
        jsonb error
        string environment
        string sdk_name
        string sdk_version
        string host_name
        string user_agent
    }
```

Key constraints and indexes:

- **users**: UUID primary key; `email` unique. `password` is nullable in the
  schema because OAuth-created accounts receive a random 64-character password
  hash instead of a chosen one.
- **login_providers**: one row per `(user_id, provider)` link, with the
  provider's own user id. The controller enforces that a provider identity
  cannot be linked to two different DevTrace accounts.
- **projects**: UUID primary key, cascade delete from user; unique
  `(user_id, slug)`; globally unique `api_key_prefix` and `api_key_hash`.
  `api_key_hash` is hidden from serialization. Only the prefix is stored in
  plaintext; the full key is shown once at creation or after regeneration.
- **monitoring_events**: UUID primary key; cascade delete from project;
  unique `(project_id, event_id)` makes ingestion idempotent; index on
  `(project_id, received_at)` for range scans. Check constraints enforce
  `status_code` 100-599, `duration_ms >= 0`, and `outcome` in
  `completed | aborted | error`.
- **personal_access_tokens**: standard Laravel Sanctum table for bearer tokens.

Context columns (`environment`, `sdk_name`, `sdk_version`, `host_name`,
`user_agent`) were added in a second migration. Event contract fields are
flattened into columns; `error` remains JSONB.

> Database note: the analytics queries depend on PostgreSQL features
> (`percentile_cont`, `date_bin`, `generate_series`, `ILIKE`, `json_agg`,
> `jsonb`). The checked-in `.env.example` still defaults to SQLite, but running
> the product locally or in production requires PostgreSQL. The local backend
> `.env` is configured for `pgsql`.

---

## 6. Backend (Laravel API)

### 6.1 Stack and conventions

- Laravel 13, PHP 8.3+, PostgreSQL, Laravel Sanctum, Laravel Socialite, Predis.
- All routes are declared in `routes/api.php` under the `/api` prefix.
- API middleware is JSON-first: guests on `/api/*` receive `401` JSON instead of
  a redirect (`bootstrap/app.php`).
- CORS allows the local frontend origins (`localhost`/`127.0.0.1` on ports
  3000 and 3001) with bearer authentication (`supports_credentials = false`).
- Authentication for browser clients is a Sanctum personal access token sent
  as `Authorization: Bearer <token>`.
- Every workspace controller resolves the project with
  `Project::where('id', $projectId)->where('user_id', $user->id)->first()` and
  returns `404` when the project does not exist or belongs to someone else.
  This is the single ownership boundary for workspace data.
- Route model parameters are constrained with `whereUuid(...)`.

### 6.2 Ingestion

**Endpoint**: `POST /api/v1/ingest`

**Auth**: `IngestionGuard` middleware.

```
Authorization: Bearer dt_live_<10-char-prefix>.<base64url-secret>
```

Guard behavior:

1. Extract the bearer token.
2. Take the substring before the first `.` as the prefix.
3. Look up the project by `api_key_prefix`.
4. Reject with `401 {"message":"Invalid API key."}` when the prefix is missing,
   the project is missing or inactive, or
   `hash_equals(project.api_key_hash, sha256(fullKey))` fails.
5. Attach the project to `$request->attributes`.

**Validation** (inline in `IngestionController`):

| Field | Rules |
| --- | --- |
| `events` | required array, 1-1000 items |
| `events.*.event_id` | required UUID |
| `events.*.schema_version` | required integer >= 1 |
| `events.*.timestamp` | required date |
| `events.*.outcome` | required, `completed \| aborted \| error` |
| `events.*.request` | required array |
| `events.*.request.method` | required string, max 16 |
| `events.*.request.path` | required string, max 2048 |
| `events.*.request.route` | nullable string, max 2048 |
| `events.*.request.user_agent` | nullable string, max 1024 |
| `events.*.request.size_bytes` | nullable integer >= 0 |
| `events.*.response` | required array |
| `events.*.response.status_code` | nullable integer 100-599 |
| `events.*.response.duration_ms` | required numeric >= 0 |
| `events.*.response.size_bytes` | nullable integer >= 0 |
| `events.*.service.environment` | nullable string, max 64 |
| `events.*.sdk.name` / `sdk.version` | nullable string, max 64 |
| `events.*.host.hostname` | nullable string, max 255 |
| `events.*.request_id` | nullable string, max 255 |
| `events.*.error` | nullable array |
| `events.*.error.name` | nullable string, max 255 |
| `events.*.error.message` / `stack` | nullable string, max 4000 |

**Success**: `202 {"message": "Event received"}`.

**Async processing**: `ProcessIngestionBatch` is queued on the dedicated
`ingest` queue with `tries = 3`, `timeout = 30`, and backoff `[5, 30]` seconds.
`handle()` maps events to `monitoring_events` rows and inserts them with
`insertOrIgnore` in chunks of 500. A failed job logs project id, event count,
and error message.

Field mapping in the job:

| Event payload | Column |
| --- | --- |
| `event_id` | `event_id` |
| `schema_version` | `schema_version` |
| `service.environment` | `environment` |
| `sdk.name` / `sdk.version` | `sdk_name` / `sdk_version` |
| `host.hostname` | `host_name` |
| `request.user_agent` | `user_agent` |
| `timestamp` | `occurred_at` |
| job receive time | `received_at` |
| `request_id` | `request_id` |
| `request.method` / `path` / `route` | `method` / `path` / `route` |
| `response.status_code` | `status_code` |
| `response.duration_ms` | `duration_ms` |
| `request.size_bytes` / `response.size_bytes` | `request_size_bytes` / `response_size_bytes` |
| `outcome` | `outcome` |
| `error` | `error` (JSON) |

A row id is generated as UUIDv7; the event's own `event_id` is stored separately.

### 6.3 Authentication

**Email/password** (`AuthController`):

| Method | Endpoint | Body | Result |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | `name` (3-255), `email`, `password` (6-255) | `201` with `token` and `user`; `401 Email Already Exist` if email exists |
| `POST` | `/api/auth/login` | `email`, `password` | `200` with `token` and `user`; invalid credentials rejected |
| `GET` | `/api/auth/me` | bearer token | `200 { message, user }` (`auth:sanctum`) |
| `POST` | `/api/auth/logout` | bearer token | deletes the current access token |

Tokens are Sanctum personal access tokens named `auth-token`. The frontend
stores the plaintext token in `localStorage` under `auth_token`.

**OAuth** (`OAuthController`, providers `google` and `github`):

| Method | Endpoint | Behavior |
| --- | --- | --- |
| `GET` | `/api/auth/{provider}/redirect` | returns `{ url }` for the stateless Socialite provider redirect |
| `GET` | `/api/auth/{provider}/callback` | handles provider callback, then redirects to the frontend |

Callback flow:

1. Unknown providers return `404`.
2. Socialite fetches the provider user statelessly.
3. Email verification is required:
   - Google: `user.email_verified === true`.
   - GitHub: calls `https://api.github.com/user/emails` with the provider token
     and requires an entry matching the email with `verified = true`.
   - Missing or unverified email redirects to
     `{FRONTEND_URL}/auth/login?oauth_error=email_not_verified`.
4. Inside a database transaction:
   - Look up an existing user through `login_providers` by provider identity.
   - Otherwise look up a user by verified email (`lockForUpdate`).
   - If no user exists, create one with the provider name/nickname/email prefix
     and a random password hash.
   - If a user exists without a name and the provider supplies one, update it.
   - If the provider is already linked to the same user with a different
     provider user id, throw an account-conflict error; otherwise create the
     `login_providers` link if missing.
5. Create a Sanctum token and redirect to
   `{FRONTEND_URL}/oauth/callback?token=<urlencoded token>`.
6. On any exception, redirect to `{FRONTEND_URL}/login?oauth_error=...` with
   `account_conflict` for "already linked" errors and `authentication_failed`
   otherwise. The Next.js app redirects `/login` to `/auth/login` while
   preserving the query string.

> Known configuration issue: the controller reads the frontend origin from
> `config('app.frontend_url')`, but `config/app.php` does not currently define a
> `frontend_url` key. Unless that key is added (for example
> `'frontend_url' => env('FRONTEND_URL', 'http://localhost:3001')`), the
> redirects resolve relative to the backend host instead of the frontend.
> `FRONTEND_URL` is present in `.env`.

### 6.4 Projects

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/projects` | create a project (`name` 3-255); returns `201 { project: { id, name, slug, api_key } }` |
| `GET` | `/api/projects` | paginated list (10 per page), newest first: `{ projects: Paginated<Project> }` |

Creation details:

- Slug is `Str::slug(name)`, falling back to `project`; collisions within the
  same user get `-2`, `-3`, ... suffixes.
- API key format: `dt_live_<10 random lowercase chars>.<43-char base64url secret>`
  (32 random bytes, no padding).
- Only `sha256(api_key)` and the prefix are stored. The plaintext `api_key` is
  returned exactly once in the creation response.
- Project list items expose `id`, `name`, `slug`, `api_key_prefix`, `is_active`,
  `created_at`.

### 6.5 Workspace API

All workspace routes require `auth:sanctum` and operate on a project owned by
the authenticated user. Every query also requires:

- `environment`: `production` or `development` (required).
- `range`: `1h | 24h | 7d | 30d` (optional, default `24h`).

Time windows are computed in UTC from `now()` backwards and compare against
`received_at` (`>= from`, `< to`). This means events are grouped by when the API
received them, not by the client's `occurred_at` timestamp.

Shared analytics definitions:

- **Error request**: `outcome = 'error' OR status_code >= 500`.
- **Aborted request**: `outcome = 'aborted' AND coalesce(status_code, 0) < 500`.
- **Error rate**: `100 * errors / requests`, rounded to 2 decimals.
- **Latency percentiles**: PostgreSQL `percentile_cont` over `duration_ms`
  (p50, p95, p99).
- **Route label**: `coalesce(route, path)` so unmatched routes (404s) group by
  concrete path while matched routes group by their Express template.

#### Overview

`GET /api/workspace/{projectId}/overview?environment=&range=`

Response:

```jsonc
{
  "project": {
    "id": "...", "name": "...", "slug": "...",
    "api_key_prefix": "dt_live_...", "is_active": true,
    "created_at": "...", "last_event_at": "..." // or null
  },
  "range": "24h",
  "from": "...", "to": "...",
  "kpis": {
    "requests": 0, "errors": 0, "aborted": 0,
    "error_rate": 0.0, "throughput_per_min": 0.0,
    "p50_ms": null, "p95_ms": null, "p99_ms": null
  },
  "slowest_routes": [
    { "route": "...", "requests": 10, "errors": 1, "error_rate": 10.0, "p95_ms": 120.5 }
  ],
  "recent_errors": [
    { "event_id": "...", "received_at": "...", "method": "GET", "path": "...",
      "route": "...", "status_code": 500, "duration_ms": 15.2, "outcome": "error",
      "error_name": "Error", "error_message": "..." }
  ],
  "recent_requests": [
    { "event_id": "...", "received_at": "...", "occurred_at": "...",
      "method": "GET", "path": "...", "route": null, "status_code": 200,
      "duration_ms": 4.2, "outcome": "completed", "environment": "production",
      "has_error": false }
  ]
}
```

Details:

- KPIs and slowest routes are range- and environment-scoped.
- `throughput_per_min = requests / max(rangeSeconds / 60, 1)`.
- Slowest routes: top 5 by p95 descending, only routes with at least 3 requests
  in the window.
- Recent errors: latest 5 project errors for the environment, across all time
  (not limited to the selected range), so the card is still populated when the
  selected window is quiet.
- Recent requests: latest 10 events for the environment across all time.
- `last_event_at` is the latest `received_at` for the environment across all
  time, used to decide whether to show the first-run empty state.

#### Requests

`GET /api/workspace/{projectId}/requests`

Query parameters: `environment`, `range`, optional `method`, `class`
(`2xx | 3xx | 4xx | 5xx`), `outcome` (`completed | aborted | error`), `route`
(matches `coalesce(route, path)` exactly), `page`. Page size is 20.

Response: `{ "requests": Paginated<RequestListItem> }`, ordered by
`received_at` descending, then internal row id descending. Item fields: `id`,
`project_id`, `event_id`, `received_at`, `occurred_at`, `method`, `path`,
`route`, `status_code`, `duration_ms`, `outcome`, `environment`.

`GET /api/workspace/{projectId}/requests/{eventId}` returns
`{ "request": MonitoringEvent }` (full row including SDK/host/user agent,
request/response sizes, and decoded `error` JSON). `404 Request not found!` when
the event is not in the project.

#### Routes

`GET /api/workspace/{projectId}/routes`

Query parameters: `environment`, `range`, optional `method`, `search`
(case-insensitive substring match on `coalesce(route, path)`), `sort`
(`requests | errors | error_rate | p95_ms | last_seen`, default `requests`),
`page`. Grouped by `coalesce(route, path), method`, paginated 20 per page.
Response: `{ "routes": Paginated<RouteListItem> }` with `route`, `method`,
`requests`, `errors`, `error_rate`, `aborted`, `p50_ms`, `p95_ms`, `p99_ms`,
`last_seen_at`. Sorting is descending with nulls last, then route and method
ascending as tie-breakers.

`GET /api/workspace/{projectId}/routes/summary`

Takes `environment`, `range`, optional `method`, `search`. Returns
`{ "summary": { "routes", "requests", "slowest_route": { route, method, p95_ms } | null,
"highest_error_rate": { route, method, error_rate } | null } }`. The summary is
computed from one grouped scan and ignores pagination/sorting.

#### Errors

`GET /api/workspace/{projectId}/errors`

Query parameters: `environment`, `range`, optional `method`, `search` (matches
route/path, error name, or error message with `ILIKE`), `page`. Includes only
error requests (`outcome = 'error' OR status_code >= 500`), ordered by
`received_at` descending, paginated 20. Response: `{ "errors": Paginated<ErrorListItem> }`
with `event_id`, `received_at`, `method`, `path`, `route`, `status_code`,
`duration_ms`, `outcome`, `error_name`, `error_message`.

`GET /api/workspace/{projectId}/errors/{eventId}` returns
`{ "request": MonitoringEvent }` (same full-event shape as the request detail).

#### Performance

All performance endpoints accept `environment` and optional `range`.

| Endpoint | Response key | Contents |
| --- | --- | --- |
| `GET .../performance/summary` | `performance_summary` | `p50_ms`, `p95_ms`, `p99_ms`, `avg_ms`, `error_rate` for range/environment |
| `GET .../performance/trend` | `performance_trend` | time buckets with `bucket`, `requests`, `errors`, `p50_ms`, `p95_ms`, `p99_ms`; zero-filled across the whole window |
| `GET .../performance/distribution` | `performance_distribution` | rows of `duration_range`, `requests`, `percentage` (only populated buckets) |
| `GET .../performance/slowest-requests` | `slowest_requests` | top 20 events by `duration_ms` descending |

Trend bucket sizes by range:

| Range | Window | Bucket |
| --- | --- | --- |
| `1h` | 3600 s | 1 minute |
| `24h` | 86400 s | 15 minutes |
| `7d` | 604800 s | 1 hour |
| `30d` | 2592000 s | 6 hours |

Trend buckets are generated with `date_bin` anchored at `2000-01-01T00:00:00Z`
and `generate_series`, left joined to the aggregated rows so empty intervals
still appear. Missing percentile values stay `null`.

Distribution buckets (based on `duration_ms`, rows with non-null duration only):

`0-100`, `100-250`, `250-500`, `500-1000`, `1000-3000`, `3000+` milliseconds.

Percentage is computed as `100 * count / total` over the window and rounded to
2 decimals. The backend returns only buckets that contain events; the frontend
service fills the remaining fixed buckets with zeros.

#### Settings

All settings endpoints are scoped to the owning user and return
`404 { "message": "Project not found" }` for missing or unowned projects.

| Method | Endpoint | Body | Response |
| --- | --- | --- | --- |
| `GET` | `/api/workspace/{projectId}/settings` | - | `{ "project": Project }` (includes `api_key_prefix`, `is_active`, `created_at`, never the hash) |
| `PUT` | `/api/workspace/{projectId}/settings/update-name` | `name` (3-255) | `{ "project": Project }`; regenerates slug using the same collision rules, excluding the current project from collision checks |
| `PUT` | `/api/workspace/{projectId}/settings/api-key/regenerate` | - | `{ "api_key": "dt_live_...", "api_key_prefix": "dt_live_..." }` |
| `DELETE` | `/api/workspace/{projectId}/settings/project/delete` | - | `200 { "message": "Project deleted successfully" }`; cascades to events |

Regeneration immediately replaces the stored prefix and hash, so any service
still using the old key receives `401` on its next ingestion attempt. The new
full key is returned once and cannot be recovered.

The rename service, hook, and endpoint exist, but the Settings General section
currently renders name, slug, and created date as read-only rows (no rename UI
is wired yet). The frontend service gracefully derives `api_key_prefix` from
`api_key` if an older backend response omits it.

---

## 7. Node/Express SDK (`@devtrace/node-express`)

### 7.1 Usage

```ts
import express from "express";
import { devTrace, devTraceErrorHandler } from "@devtrace/node-express";

const app = express();
const tracer = devTrace({
  apiKey: process.env.DEVTRACE_API_KEY!,
  endpoint: "http://localhost:8000/api/v1/ingest",
  serviceName: "orders-api",
  environment: "production",
});

app.use(tracer);
// ... routes ...
app.use(devTraceErrorHandler()); // register after routes

const server = app.listen(3000);

process.on("SIGTERM", async () => {
  await tracer.shutdown();
  server.close();
});
```

`devTrace()` returns an Express middleware function that also carries
`flush(): Promise<void>` and `shutdown(timeoutMs?): Promise<void>`.

### 7.2 Options and defaults

| Option | Default | Validation / notes |
| --- | --- | --- |
| `apiKey` | required | non-empty string after trim, otherwise throws |
| `endpoint` | `http://localhost:8000/api/v1/ingest` | must parse as a URL (placeholder until a production endpoint exists) |
| `serviceName` | `null` | shown in `service.name` |
| `environment` | `process.env.NODE_ENV`, then `development` | stored in `service.environment` |
| `batchSize` | 50 | integer 1-1000 (upper bound enforced in `resolveOptions`) |
| `flushIntervalMs` | 5000 | periodic full flush |
| `maxQueueSize` | 1000 | bounded queue; oldest event dropped when full |
| `maxRetries` | 3 | retries after the first attempt (up to 4 tries per batch) |
| `timeoutMs` | 5000 | per-request timeout via `AbortSignal.timeout`; also default `shutdown` deadline |
| `retryBaseDelayMs` | 1000 | exponential backoff base (1s, 2s, 4s with jitter) |

Hard cap: any retry delay, including a server `Retry-After`, is clamped to
30 seconds. Requests use `fetch` with:
`Authorization: Bearer <apiKey>`, `Content-Type: application/json`, and
`User-Agent: devtrace-node-express/<version>`, body `{ events: [...] }`.

### 7.3 Capture behavior

- **No impact guarantee**: instrumentation, event building, and transport are
  wrapped so SDK failures warn via `console.warn` and never throw into the host
  request path. The periodic timer and retry sleeps are `unref()`ed so they do
  not keep the process alive.
- **Request id**: uses an incoming `x-request-id` if it matches
  `^[A-Za-z0-9._:-]{1,128}$`; otherwise generates a UUID. The resolved id is
  returned on the response `x-request-id` header and stored in the event.
- **Route template**: intercepts Express's `req.route` assignment to capture
  `baseUrl + route.path` while the router is still in scope (for example
  `/api/users/:id`), even if the error later propagates. Unmatched requests have
  `route: null`.
- **Timing and outcome**: uses `process.hrtime.bigint()`; on response `close`,
  outcome is `error` if `devTraceErrorHandler` captured an error, `completed` if
  `res.writableFinished`, otherwise `aborted`. Duration is rounded to 2 decimals.
  status and response size are `null` if headers were never sent.
- **Request data**: method, path without query string, content-length parsed to
  bytes, trimmed user agent.
- **Error capture**: `devTraceErrorHandler` must be registered after routes. It
  stores the thrown value on a symbol-keyed request property and forwards it
  with `next(err)`, so existing error middleware still runs. `Error` instances
  serialize `{ name, message, stack }` (stack truncated to 4000 chars); non-Error
  throws become `{ name: "NonError", message: String(value) }`.
- **Explicit non-goals today**: request/response bodies, headers, cookies, query
  strings, client IP addresses, and database spans are not captured.

### 7.4 Event contract (schema version 1)

```jsonc
{
  "schema_version": 1,
  "event_id": "<uuid v4>",
  "request_id": "<incoming or generated id>",
  "timestamp": "<ISO-8601 request start time>",
  "sdk": { "name": "node-express", "version": "0.1.0", "language": "node" },
  "service": { "name": "orders-api", "environment": "production" },
  "host": { "hostname": "<os.hostname()>", "pid": 1234, "runtime_version": "v20.x" },
  "request": {
    "method": "GET",
    "path": "/orders/42",
    "route": "/orders/:id",
    "user_agent": "curl/8.0",
    "size_bytes": 0
  },
  "response": { "status_code": 200, "duration_ms": 12.34, "size_bytes": 512 },
  "outcome": "completed",
  "error": null
}
```

`host` is computed once per process. `event_id` is generated per request at
event-build time. The backend accepts schema versions `>= 1` and stores the
value as-is.

### 7.5 Queue and transport behavior

- **Queue**: bounded FIFO array (`EventQueue`); when full, the oldest event is
  shifted out and counted as dropped.
- **Batching**: `enqueue` triggers a size-based drain as soon as the queue holds
  at least `batchSize` events. That drain sends only *full* batches, leaving a
  remainder for the timer so a steady trickle does not produce one-event POSTs.
- **Flush modes**: timer, manual `flush()`, and `shutdown()` force a drain of
  the entire queue including a partial final batch. Only one drain runs at a
  time; a forced flush arriving mid-drain upgrades the running drain via a
  `force` flag. Batches are sent sequentially, never in parallel.
- **Retry policy**:
  - `2xx` -> delivered (response body is drained and ignored).
  - `429` -> retry, honoring `Retry-After` (seconds or HTTP date), clamped to
    30 s.
  - `5xx` -> retry.
  - Network error / timeout -> retry.
  - Other `4xx` -> permanent drop with a warning (same request would fail the
    same way again).
  - Backoff for retries without `Retry-After`: `base * 2^attempt * (1 + random 0-0.5)`,
    capped at 30 s.
  - After `maxRetries` exhausted, the batch is dropped with a warning.
- **Shutdown**: sets `closed` (late events ignored), clears the interval timer,
  races a final full flush against a deadline (default 5000 ms), and warns with
  the number of unsent events if the deadline wins. It is idempotent. The SDK
  does not install its own signal handlers; the host app decides when to call it.
- **Delivery semantics**: at-least-once until a batch succeeds; if a POST
  succeeds server-side but the response is lost, the retry may duplicate
  `event_id`s, which the database deduplicates with `insertOrIgnore`. Delivery
  is best-effort: events live only in memory and can be dropped under overload
  or process exit if `shutdown()` is not wired.
- **Tests**: `tests/transport.test.ts` covers the transport behaviors (batching,
  retry classification, `Retry-After`, backoff cap, shutdown semantics).

---

## 8. Frontend (Next.js dashboard)

### 8.1 Stack

- Next.js 16.5 (App Router) + React 19 + TypeScript.
- Tailwind CSS v4 (Turbopack loader), shadcn-style UI primitives on Radix UI,
  `lucide-react` icons, `tw-animate-css`.
- TanStack Query v5 for server state, Axios for HTTP.
- `react-hook-form` + `zod` for auth and project forms.
- Recharts for performance charts.
- Server components are kept thin: page files render client screen components.
  Console pages export `instant = false` to opt out of static instant navigation.

### 8.2 Routes

| Route | Screen |
| --- | --- |
| `/` | Public landing page |
| `/auth/login` | Login (email/password + Google/GitHub) |
| `/auth/signup` | Registration |
| `/oauth/callback` | OAuth handshake: verifies token, caches user, redirects to `/console` |
| `/login` | Next.js redirect to `/auth/login` (preserves OAuth error query params) |
| `/console` | Project list and create-project modal (protected) |
| `/console/[project-id]/workspace/overview` | Overview |
| `/console/[project-id]/workspace/requests` | Requests |
| `/console/[project-id]/workspace/routes` | Routes |
| `/console/[project-id]/workspace/errors` | Errors |
| `/console/[project-id]/workspace/performance` | Performance |
| `/console/[project-id]/workspace/settings` | Settings |

### 8.3 Frontend architecture

- **HTTP client** (`src/lib/axios.ts`): base URL from
  `NEXT_PUBLIC_API_URL` (local: `http://127.0.0.1:8000/api`), JSON headers,
  no cookies; request interceptor attaches `Authorization: Bearer <auth_token>`
  from `localStorage`. Responses in `4xx` are passed through to services.
- **Error normalization** (`src/lib/api-error.ts`): `apiMessage(error, fallback)`
  extracts Laravel validation messages or `message` fields into a string; hooks
  and screens type query/mutation errors as `string`. `apiStatus(error)` exposes
  the HTTP status for special handling (for example, dropping an invalid token).
- **Services** (`src/services/`): one module per feature (`authService`,
  `projectsService`, and `workspaceServices/*`). Each unwraps the Laravel
  response envelope and normalizes performance values from string/number to
  `number | null` because PostgreSQL aggregates may arrive as strings.
- **Hooks** (`src/hooks/`): TanStack Query hooks own query keys and cache
  behavior. List hooks normalize filter values (trim, `null`) before building
  keys so `undefined` and `""` never create duplicate cache entries, and use
  `keepPreviousData` so pagination/range changes keep the old view visible.
  Mutation hooks update caches eagerly where appropriate and invalidate related
  keys (`settings` mutations update `settingsKeys.general`, overview keys, and
  project list keys; project deletion removes every cached query whose key
  includes the deleted project id).
- **Auth guard** (`components/auth/auth-guard.tsx`): `mode="protected"` waits
  for `useAuth()` and redirects guests to `/auth/login`; `mode="guest"` sends
  signed-in users to `/console`. A pending state shows a minimal status screen
  so protected content never flashes for guests.
- **Session**: `useAuth()` calls `/auth/me` when `auth_token` exists, caches the
  user for 5 minutes, and removes the token on `401`. Login/register store the
  token and seed the `auth` query cache. Logout calls `/auth/logout`, always
  clears local storage, removes auth queries, and the UI redirects to login.
- **OAuth callback**: reads `token` (or `error`/`oauth_error`) from the query
  string. With a token it stores it, calls `/auth/me` with that bearer token,
  caches the user, and routes to `/console`; on failure it clears both
  `auth_token` and `user` and displays a mapped error with a retry link. Without
  a token or with an error param it renders mapped copy from
  `src/lib/oauth-error.ts` (`access_denied`, `email_not_verified`,
  `account_conflict`, `authentication_failed`, `missing_token`, fallback).
- **Theme**: `ThemeToggle` updates `devtrace-theme` in `localStorage` and toggles
  the `dark` class; an inline script in the root layout applies the stored or
  system theme before first paint to avoid a flash.
- **Query client** (`lib/queryClient.ts`): retries disabled for queries and
  mutations; no refetch on window focus; browser singleton, fresh client per
  server render.

### 8.4 Design system

- Tokens are defined in `src/app/globals.css` as CSS variables using OKLCH
  values, mapped into Tailwind v4 via `@theme inline`. Light and `.dark`
  variants define background, foreground, card, muted, border, destructive,
  sidebar, and five chart colors.
- Primary accent: lime `oklch(0.841 0.238 128.85)` with dark primary-foreground;
  chart palette is a lime-to-deep-green ramp.
- Typography: Space Grotesk as `--font-sans` / heading font; Geist Mono for code
  samples, slugs, and key prefixes; numeric KPI tiles use a tabular-numeral
  utility class.
- Shared layout utilities: `.shell` horizontal padding clamp and `.frame`
  centered fixed content column, with rounded-2xl bordered cards, pill buttons,
  muted metadata rows, and consistent skeleton/empty/error states across screens.
- Motion respects `prefers-reduced-motion` (smooth scrolling disabled).

### 8.5 Public landing page

`src/app/page.tsx` composes `SiteHeader`, a hero with `DashboardDemo`,
`HowItWorks`, a capabilities section, a specification/defaults table, FAQ, SDK
install section with `CopyButton`, and `SiteFooter`. Header includes theme toggle
and auth/console entry actions depending on session state.

### 8.6 Auth screens

Shared auth shell and components (`auth-shell`, `auth-panels`, `form-field`,
`auth-submit`, `auth-notice`, `social-auth-buttons`, `oauth-error-notice`).

- **Login**: email + password with zod validation, inline form error, notice
  when credentials are invalid, Google/GitHub buttons that request the provider
  redirect URL then navigate to it, and an OAuth error notice sourced from the
  `oauth_error` query parameter.
- **Signup**: name, email, password validation; surfaces already-registered
  errors; stores token and redirects to `/console`.
- **OAuth callback**: three visual states (authenticating, success, error) with
  the handshake panel and retry action.

### 8.7 Projects console

`/console` renders `ProjectsScreen` inside `AuthGuard mode="protected"`.

- Header with brand, user context, theme toggle, and sign-out.
- Paginated project cards/list (10 per page) showing name, slug, API key prefix,
  active state, created date, and workspace link.
- "New project" opens `CreateProjectModal` (name validation, loading/error
  states). On success it shows the created project's plaintext API key once with
  a copy button and an explicit warning that the key cannot be shown again.
- Empty, loading, error-with-retry, and pagination states are handled.
- Date parsing trims Laravel microsecond precision before constructing `Date`.

### 8.8 Workspace shell

`WorkspaceShell` wraps every workspace screen:

- shadcn sidebar, collapsible to icons, with a **Monitor** group (Overview,
  Requests, Routes, Errors, Performance) and a **Project** group (Settings).
  Navigation links preserve the current `?environment=` query.
- Sidebar header contains `ProjectSelector` (switch between user projects,
  navigating to the same workspace section where applicable) and
  `EnvironmentSelector` (`development` / `production`, updates the URL query
  and resets/keeps page state as implemented).
- Footer has "All projects"; the inset header has breadcrumb, user name, theme
  toggle, and sign out. Mobile sidebar closes on navigation; pending project
  data shows skeleton blocks.
- Environment parsing treats anything other than `production` as `development`
  (`parseEnvironment`). Requests to the API always include the resolved
  environment.

### 8.9 Workspace screens

Every data screen follows the same pattern: load project identity from the
overview query (or settings for the settings screen), fetch the screen's data
through dedicated hooks, show skeletons on first load, a fatal error panel with
"Try again" and "All projects" when no data exists, and a non-blocking inline
banner with retry when a refresh fails while stale data is still visible.
Refresh buttons show spinning/`Refreshing...` state; range tabs are local state
defaulting to `24h` and passed to the API as the `range` parameter.

**Overview**

- Header: project name, environment pill, slug, last-seen indicator, active
  range, range tabs (`1h`, `24h`, `7d`, `30d`), refresh button.
- First-run empty state when `last_event_at` is null: waiting message, ingest
  URL (derived from `NEXT_PUBLIC_API_URL` + `/v1/ingest`) with copy button, and
  API key prefix reminder.
- KPI grid: Requests (with aborted count note), Error rate, p95 latency (with
  p50/p99 note), Throughput per minute.
- When the selected range has zero requests but older events exist: info banner
  explaining activity is outside the range, with "Widen to 30d" action.
- Three cards: slowest routes (p95, request count, errors, error rate), recent
  errors (error name/message, status, route/path, duration), recent requests
  (method, route/path, status, duration). Cards link into the full screens where
  applicable.

**Requests**

- Range tabs + refresh in header; filters for method, status class
  (`2xx`-`5xx`), outcome, and route text; filter changes reset page to 1.
- Table shows method, route/path, status badge, duration, outcome badge,
  timestamp; row click opens `RequestDetailSheet`.
- Detail sheet fetches `GET .../requests/{eventId}` with `useRequest` and shows
  identifiers (event id, request id), SDK/version, host, user agent, sizes,
  status/outcome/duration, timestamps, matched route and path, and error details
  (name, message, stack) when present. It handles loading and error states.
- Empty state for no data in range, with widen-to-30d action when applicable;
  pagination with prev/next and range summary.

**Routes**

- Range tabs + refresh; summary cards from `/routes/summary`: total routes,
  total requests, slowest route (method + p95), highest error rate route.
- Filters: method, search text; sort selector (`requests`, `errors`,
  `error_rate`, `p95_ms`, `last_seen` mapped to `last_seen`); sort/filter changes
  reset page.
- Table columns: route (with method badge), requests, errors/error rate,
  aborted, p50/p95/p99, last seen. Paginated.
- Empty/error/skeleton states consistent with other screens.

**Errors**

- Range tabs + refresh; filters: method and search (matches route, error name,
  error message).
- Table: route/path, method, status, error name/message preview, duration,
  timestamp, outcome. Row click opens `ErrorDetailSheet` backed by
  `GET .../errors/{eventId}`, showing the full event and error stack.
- Pagination; empty state with widen-range action; skeleton and retry states.

**Performance**

- Range tabs + refresh.
- Summary tiles: p50, p95, p99, average latency, error rate (from
  `/performance/summary`).
- Latency trend chart (Recharts) over time buckets showing request volume and
  p50/p95/p99 lines; empty/loading/error states.
- Latency distribution chart across the six fixed duration buckets; the service
  fills missing buckets with zero counts so the histogram always covers the full
  scale.
- Slowest requests card/table listing up to 20 requests ordered by duration; row
  action opens the request detail view (or links to it) where wired.
- All four queries run in parallel via `usePerformance` with `keepPreviousData`.

**Settings**

- Screen loads `GET .../settings`; header and sidebar are fed from the fetched
  project so name/slug stay consistent even before navigating.
- Internal left nav (`SettingsNav`) with three sections: General, API key,
  Danger zone. Selection is local state, defaulting to General.
- **General**: read-only definition list of project name, slug (`/{slug}`), and
  created-at formatted timestamp, inside an `OverviewCard`. (Rename endpoint
  and `useUpdateProjectName` exist but no rename control is rendered.)
- **API key**: shows the current `api_key_prefix` followed by a masked bullet
  suffix, explanatory copy, and a warning that regenerating invalidates the old
  key immediately. "Regenerate key" opens a confirmation dialog that explains
  the old key stops working and every sender must be updated. Confirming calls
  `PUT .../settings/api-key/regenerate`: while pending the dialog is busy and
  closable only when settled; on error the dialog shows a titled error notice
  and stays open for retry; on success the same dialog switches to a "New API
  key" view with the full key (only time it is shown), a copy button, a warning
  that only the hash is stored, and a "Done" button that receives focus.
  Closing resets the mutation state and generated key; the hook updates the
  cached project prefix and invalidates overview/project lists.
- **Danger zone**: destructive-styled card explaining permanent deletion of the
  project, API key, and all events. "Delete project" opens a confirmation dialog
  naming the project and warning that the action cannot be undone; confirming
  calls `DELETE .../settings/project/delete`. On success it closes the dialog,
  removes cached workspace queries for that project, invalidates the project
  list, and replaces the route with `/console`. On failure the dialog shows the
  error and remains open. Cancel, Escape, and backdrop behavior are handled by
  `SettingsDialog`, with focus management and busy-state locking.
- Page-level skeleton, fatal load error with retry + "All projects", and a
  refresh-failure banner when stale project data is still displayed.

---

## 9. Implemented milestones

| Commit | Change |
| --- | --- |
| `0c98edc` | Project creation endpoint and `IngestionGuard` middleware |
| `9e7b31d` | Auth guard, project creation UI, and main console page |
| `072f6ba` | Ingestion batch job and dispatch from `IngestionController` |
| `6237589` | Console Overview |
| `f1bbea8` | Requests console section |
| `7327a96` | Routes console section |
| `0c02ad2` | Errors console section |
| `a2842de` | Environment switching in a project |
| `221e035` | Performance console section (summary, trend, distribution, slowest) |
| `74a6e81` | Backend OAuth (Google/GitHub) via Socialite |
| `a0040cf` | Frontend OAuth (social buttons, callback screen, error copy) |
| `0ae30fc` | Settings page (General, API key, Danger zone) with backend fixes |

Earlier work not itemized above includes the SDK implementation, landing page,
email/password auth, project listing, and shared UI foundation.

---

## 10. Local development and configuration

### Backend (`Platform/backend`)

Requirements: PHP 8.3+, Composer, PostgreSQL, queue worker, Redis (local
configuration uses `QUEUE_CONNECTION=redis`; any Laravel queue backend works).

Environment variables of note:

| Variable | Purpose |
| --- | --- |
| `APP_URL` | backend origin (local: `http://localhost:8000`) |
| `FRONTEND_URL` | frontend origin used for OAuth redirects (local: `http://localhost:3001`) |
| `DB_CONNECTION=pgsql` plus `DB_*` | PostgreSQL connection required by analytics SQL |
| `QUEUE_CONNECTION` | queue driver for `ProcessIngestionBatch` (redis locally) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | Socialite Google provider |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` / `GITHUB_REDIRECT_URI` | Socialite GitHub provider (callback needs `user:email` scope configured on provider driver/credentials) |

Typical workflow:

```sh
composer install
php artisan migrate
php artisan serve --port=8000
php artisan queue:work --queue=ingest,default
```

The queue worker is required for ingested events to appear in the dashboard,
because the ingestion endpoint only acknowledges and dispatches the job. The
ingestion queue is named `ingest`.

### Frontend (`Platform/frontend`)

```sh
npm install
# .env: NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
npm run dev -- --port 3001
```

CORS in the backend allows ports 3000 and 3001 on both `localhost` and
`127.0.0.1`. Build and lint use `npm run build` / `npm run lint`.

### SDK (`SDKs/node-express`)

```sh
npm install
npm run typecheck
npm test
npm run build
```

Runtime: Node >= 18. Peer dependencies: Express 4 or 5. Package is ESM with
CJS/ESM outputs built by `tsdown` (`dist/index.mjs`, `dist/index.cjs`, plus
type declarations). Current version `0.1.0`; default endpoint still points at
`http://localhost:8000/api/v1/ingest`.

---

## 11. Testing and verification

- **SDK**: Vitest suite in `tests/transport.test.ts` covering queue/batching,
  retry classification (`429`, `5xx`, network, permanent `4xx`), `Retry-After`
  clamping, backoff cap, forced flush upgrading size-triggered drain, and
  shutdown deadline/idempotency behavior. `npm run typecheck` is available.
- **Backend**: Laravel PHPUnit setup exists (`phpunit.xml`, `tests/`). During
  the Settings work, the API was exercised live: settings GET and 404 cases for
  missing/unowned projects, slug collision/same-name rename behavior, API key
  regeneration returning a new prefix and invalidating the old key, validation
  errors (`422`), and delete cascading with a follow-up `404`.
- **Frontend**: settings flows were verified in a real browser against the live
  backend, including modal Escape/Cancel/confirm paths, copying the regenerated
  key, prefix refresh, error/retry states, delete redirect and list refresh, and
  responsive/theme checks at 390, 768, 1024, and 1440 px in light and dark mode.
  Lint and type checks were run for the settings change.
- **Not yet automated as a committed end-to-end suite**: ingestion-to-dashboard
  flow, OAuth provider callbacks (require real provider credentials), and
  cross-screen Playwright regression coverage.

---

## 12. Known limitations and next steps

### Known limitations / gaps

1. **OAuth frontend URL config**: `OAuthController` reads
   `config('app.frontend_url')`, but `config/app.php` does not define that key.
   Add it from `FRONTEND_URL` so OAuth redirects target the frontend origin.
2. **OAuth provider scopes**: GitHub email verification calls
   `/user/emails`; ensure the GitHub driver requests the `user:email` scope and
   Google requests the email/profile scopes.
3. **Rename is API-only**: `PUT .../settings/update-name` and
   `useUpdateProjectName` exist, but the General section is display-only.
4. **SDK default endpoint** points at localhost and the package is not yet
   published to npm (`files: ["dist"]`, package version `0.1.0`).
5. **Delivery telemetry**: dropped-batch and shutdown warnings only go to
   `console.warn`; there is no SDK-side metrics or local spool. The queue is
   in-memory and best-effort.
6. **No retention/rollup job**: `monitoring_events` grows unbounded; all
   aggregates are computed on raw rows at query time. The index is
   `(project_id, received_at)`; environment and outcome/status filters are not
   indexed. Heavy projects will need retention policies, partitioning, or
   pre-aggregation.
7. **Event ingestion timing**: workspace windows filter `received_at`, while
   `occurred_at` is stored. Clock skew or delayed batches can place events in a
   different window than the client observed.
8. **Timestamps in Responses**: some endpoints rely on Eloquent model
   serialization (`received_at`, `occurred_at`) while others format ISO strings
   explicitly; the frontend trims microseconds before parsing where needed.
   Standardizing serialization would reduce parsing edge cases.
9. **Settings General / UI scope**: no rename UI, no project archive toggle
   (the `is_active` flag exists in the schema/guard), no team/member model.
10. **Environment model is fixed** to `development` and `production`. Events
    with any other `service.environment` are stored but never surfaced by the
    workspace queries.
11. **API key scope**: a single active API key per project; regeneration
    revokes the previous key instantly with no overlap/grace period.
12. **Backend `.env.example` mismatch**: ships with `DB_CONNECTION=sqlite`,
    while the analytics queries require PostgreSQL.
13. **`SDK.md` status line**: describes the ingestion contract as unverified and
    the endpoint as non-existent. That note is stale; the endpoint, guard, and
    batch job are implemented.

### Suggested next steps

- Fix `config/app.php` frontend URL and confirm OAuth end-to-end against real
  Google/GitHub apps.
- Wire the rename UI in Settings General (form, validation, optimistic/cache
  updates already supported by the hook).
- Add backend feature tests for ingestion auth/validation/job idempotency and
  every workspace endpoint (especially ownership `404`s and date-range math).
- Add a committed Playwright suite covering auth, project creation, ingestion
  via SDK, and each workspace screen.
- Configure a production ingestion URL and publish the SDK with a changelog and
  install docs.
- Introduce retention/partitioning on `monitoring_events` and add composite
  indexes aligned with workspace filters (`project_id, environment,
  received_at`).
- Move runtime configuration for API base URL, CORS origins, and OAuth
  redirects into documented environment templates for staging/production.
