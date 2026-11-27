export const SDK_NAME = "node-express";
export const SDK_VERSION = "0.1.0";
export const SCHEMA_VERSION = 1 as const;

// TODO: replace with the production ingestion URL before publishing to npm.
export const DEFAULT_ENDPOINT = "http://localhost:8000/api/v1/ingest";

export const REQUEST_ID_HEADER = "x-request-id";

// Transport defaults. These are DEFAULT values: users can override them through
export const DEFAULT_MAX_RETRIES = 3;          // retries after the first try → max 4 tries per batch
export const DEFAULT_RETRY_BASE_DELAY_MS = 1000; // first backoff wait; doubles every retry (1s, 2s, 4s)

// Hard ceiling for any single wait, including a server's Retry-After.
// Not configurable: it protects the user's app from a server asking for absurd waits.
export const MAX_RETRY_DELAY_MS = 30_000;

export const DEFAULT_BATCH_SIZE=50;
export const DEFAULT_FLUSH_INTERVAL_MS=5000;
export const DEFAULT_MAX_QUEUE_SIZE=1000;
export const DEFAULT_TIMEOUT_MS=5000;

// How long shutdown() waits for the final flush before giving up.
// Long enough for one last batch to land, short enough that a dead
// ingestion server can't hold the user's process open for long.
export const DEFAULT_SHUTDOWN_TIMEOUT_MS=5000;

