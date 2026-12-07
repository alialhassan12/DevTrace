"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

const BATCH_SIZE = 50;
const FLUSH_SECONDS = 5;
const HISTORY = 60;
const VISIBLE_ROWS = 9;
const CLOCK_START = 9 * 3600 + 41 * 60 + 6; // 09:41:06
const DAY = "2026-12-07";

const nf = new Intl.NumberFormat("en-US");

type Method = "GET" | "POST" | "PATCH" | "DELETE";
type Outcome = "completed" | "error";

type Row = {
  id: string;
  method: Method;
  route: string;
  status: number;
  ms: number;
  clock: string;
  iso: string;
  outcome: Outcome;
};

type Bucket = {
  n: number;
  samples: number;
  errors: number;
  clientErrors: number;
  durs: number[];
};

type State = {
  rows: Row[];
  buckets: Bucket[];
  seq: number;
  pending: number;
  postTimes: number[];
  lastBatch: number;
  t: number;
};

type Filter = "all" | "2xx" | "4xx" | "5xx";

const ROUTES: { method: Method; route: string; weight: number }[] = [
  { method: "GET", route: "/orders/:id", weight: 22 },
  { method: "GET", route: "/orders", weight: 16 },
  { method: "GET", route: "/products/:id", weight: 18 },
  { method: "POST", route: "/auth/token", weight: 12 },
  { method: "GET", route: "/health", weight: 11 },
  { method: "POST", route: "/checkout", weight: 9 },
  { method: "PATCH", route: "/orders/:id", weight: 8 },
  { method: "DELETE", route: "/cart/:id", weight: 4 },
];

const STATUS_RUNS: [number, number][] = [
  [200, 0.74],
  [201, 0.8],
  [204, 0.85],
  [304, 0.89],
  [400, 0.915],
  [404, 0.95],
  [422, 0.975],
  [500, 0.993],
  [503, 1],
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRoute(r: number) {
  let acc = 0;
  for (const route of ROUTES) {
    acc += route.weight / 100;
    if (r <= acc) return route;
  }
  return ROUTES[0];
}

function pickStatus(r: number) {
  for (const [code, share] of STATUS_RUNS) {
    if (r <= share) return code;
  }
  return 503;
}

function duration(rnd: () => number, status: number) {
  const r = rnd();
  if (status >= 500) return 180 + Math.round(r * 1600);
  if (status === 304) return 2 + Math.round(r * 6);
  if (status >= 400) return 6 + Math.round(r * 40);
  // A slow tail on the successful path is what makes p95 worth reading.
  if (r > 0.94) return 120 + Math.round(rnd() * 380);
  return 4 + Math.round(r * 46);
}

function clockOf(seconds: number) {
  const s = seconds % 86400;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

function makeRow(rnd: () => number, seq: number): Row {
  const route = pickRoute(rnd());
  const status = pickStatus(rnd());
  const ms = duration(rnd, status);
  const clock = clockOf(CLOCK_START + seq);
  const id = `req_${((seq * 2654435761) % 2176782336).toString(36)}`;
  return {
    id,
    method: route.method,
    route: route.route,
    status,
    ms,
    clock,
    iso: `${DAY}T${clock}Z`,
    outcome: status >= 500 ? "error" : "completed",
  };
}

function makeBucket(rnd: () => number, n: number): Bucket {
  const samples = Math.min(n, 12);
  const durs: number[] = [];
  let errors = 0;
  let clientErrors = 0;
  for (let i = 0; i < samples; i++) {
    const status = pickStatus(rnd());
    if (status >= 500) errors++;
    else if (status >= 400) clientErrors++;
    durs.push(duration(rnd, status));
  }
  return { n, samples, errors, clientErrors, durs };
}

function createState(): State {
  const rnd = mulberry32(20261207);
  const buckets: Bucket[] = [];
  for (let i = 0; i < HISTORY; i++) {
    const n = Math.max(1, Math.round(5 + Math.sin(i / 4.5) * 2 + rnd() * 3));
    buckets.push(makeBucket(rnd, n));
  }
  const rows: Row[] = [];
  for (let i = 0; i < VISIBLE_ROWS; i++) rows.unshift(makeRow(rnd, i + 1));
  const postTimes = Array.from({ length: 8 }, (_, i) => HISTORY - 2 - i * 7);
  return {
    rows,
    buckets,
    seq: VISIBLE_ROWS,
    pending: 17,
    postTimes,
    lastBatch: 50,
    t: HISTORY,
  };
}

function step(state: State, rps: number, rnd: () => number): State {
  const t = state.t + 1;
  const n = Math.max(0, Math.round(rps * (0.72 + rnd() * 0.56)));
  const buckets = [...state.buckets.slice(-(HISTORY - 1)), makeBucket(rnd, n)];

  // The table shows a readable tail of the stream; the counters below use every
  // event, so the batch arithmetic stays exact.
  const shown = Math.min(n, 3);
  const fresh: Row[] = [];
  for (let i = 0; i < shown; i++) fresh.push(makeRow(rnd, state.seq + i + 1));
  const rows = [...fresh.reverse(), ...state.rows].slice(0, VISIBLE_ROWS);

  let pending = state.pending + n;
  let lastBatch = state.lastBatch;
  const postTimes = state.postTimes.slice();
  while (pending >= BATCH_SIZE) {
    pending -= BATCH_SIZE;
    lastBatch = BATCH_SIZE;
    postTimes.push(t);
  }
  if (t % FLUSH_SECONDS === 0 && pending > 0) {
    lastBatch = pending;
    postTimes.push(t);
    pending = 0;
  }

  return {
    rows,
    buckets,
    seq: state.seq + shown,
    pending,
    postTimes: postTimes.slice(-180),
    lastBatch,
    t,
  };
}

function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "2xx", label: "2xx" },
  { key: "4xx", label: "4xx" },
  { key: "5xx", label: "5xx" },
];

const matches = (row: Row, filter: Filter) =>
  filter === "all" ||
  (filter === "2xx"
    ? row.status < 400
    : filter === "4xx"
      ? row.status >= 400 && row.status < 500
      : row.status >= 500);

const dotClass = (status: number) =>
  status >= 500
    ? "bg-destructive"
    : status >= 400
      ? "bg-muted-foreground"
      : "bg-primary";

export function DashboardDemo() {
  const [state, setState] = useState<State>(createState);
  const [rps, setRps] = useState(6);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // A stable generator for the live steps. Lazy state keeps one instance per
  // mount without touching a ref during render.
  const [seed] = useState(() => mulberry32(0x9e3779b9));

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setState((s) => step(s, rps, seed));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, rps, seed]);

  const totals = useMemo(() => {
    const requests = state.buckets.reduce((sum, b) => sum + b.n, 0);
    const samples = state.buckets.reduce((sum, b) => sum + b.samples, 0);
    const errors = state.buckets.reduce((sum, b) => sum + b.errors, 0);
    const clientErrors = state.buckets.reduce(
      (sum, b) => sum + b.clientErrors,
      0,
    );
    const durs = state.buckets.flatMap((b) => b.durs);
    const posts = state.postTimes.filter((x) => x > state.t - HISTORY).length;
    const rate = samples ? (errors / samples) * 100 : 0;
    const clientRate = samples ? (clientErrors / samples) * 100 : 0;
    return {
      requests,
      posts,
      rate,
      clientRate,
      okRate: Math.max(0, 100 - rate - clientRate),
      p95: percentile(durs, 0.95),
    };
  }, [state]);

  const visibleRows = state.rows.filter((row) => matches(row, filter));
  const selected = state.rows.find((row) => row.id === selectedId) ?? state.rows[0];
  const max = Math.max(8, ...state.buckets.map((b) => b.n));
  const nextFlush = FLUSH_SECONDS - (state.t % FLUSH_SECONDS);
  const filledCells = Math.ceil(state.pending / (BATCH_SIZE / 10));

  const eventJson = selected
    ? `{
  "request_id": "${selected.id}",
  "timestamp": "${selected.iso}",
  "request": { "method": "${selected.method}",
               "route": "${selected.route}" },
  "response": { "status_code": ${selected.status},
                "duration_ms": ${selected.ms} },
  "outcome": "${selected.outcome}",
  "schema_version": 1
}`
    : "";

  return (
    <div className="console" data-ui>
      <div className="console-screen">
        {/* chrome */}
        <div className="flex items-center justify-between gap-4 bg-muted/50 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 shrink-0 rounded-full bg-primary",
                !paused && "live-dot",
              )}
            />
            <p className="truncate text-[13px] font-medium">orders-api</p>
            <p className="hidden rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground sm:block">
              production
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <p className="hidden text-[12px] text-muted-foreground sm:block">
              Last 60 seconds
            </p>
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              {paused ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-3"
                  aria-hidden="true"
                >
                  <path d="M8 5.5v13l11-6.5Z" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-3"
                  aria-hidden="true"
                >
                  <rect x="7" y="5" width="3.5" height="14" rx="1" />
                  <rect x="13.5" y="5" width="3.5" height="14" rx="1" />
                </svg>
              )}
              {paused ? "Resume" : "Pause"}
            </button>
          </div>
        </div>

        {/* numbers */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 px-4 pb-4 pt-4 sm:grid-cols-4 sm:px-5">
          {[
            { value: nf.format(totals.requests), unit: "", label: "requests / min" },
            { value: String(totals.p95), unit: "ms", label: "p95 latency" },
            { value: totals.rate.toFixed(1), unit: "%", label: "5xx rate" },
            {
              value: String(totals.posts),
              unit: "",
              label: "POSTs / min",
              note: `${state.lastBatch} events each`,
            },
          ].map((kpi) => (
            <div key={kpi.label}>
              <p className="nums text-[26px] font-medium leading-none tracking-tight sm:text-[30px]">
                {kpi.value}
                {kpi.unit ? (
                  <span className="ml-0.5 text-[15px] font-normal text-muted-foreground">
                    {kpi.unit}
                  </span>
                ) : null}
              </p>
              <p className="mt-2 text-[12.5px] leading-4 text-muted-foreground">
                {kpi.label}
                {kpi.note ? (
                  <span className="block text-[11.5px] opacity-70">
                    {kpi.note}
                  </span>
                ) : null}
              </p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-12">
          {/* stream */}
          <div className="min-w-0 px-4 pb-4 sm:px-5 lg:col-span-7">
            <div className="flex items-baseline justify-between gap-3 pt-4">
              <p className="text-[12.5px] text-muted-foreground">
                Requests, per second
              </p>
              <div className="flex gap-1">
                {FILTERS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFilter(item.key)}
                    aria-pressed={filter === item.key}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11.5px] transition-colors",
                      filter === item.key
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="mt-3 flex h-20 items-end gap-[2px] sm:h-24"
              aria-hidden="true"
            >
              {state.buckets.map((bucket, index) => (
                <span
                  key={index}
                  className="flex-1 rounded-[1px] bg-primary"
                  style={{
                    height: `${Math.max(3, (bucket.n / max) * 100)}%`,
                    opacity: 0.4 + 0.6 * (index / (HISTORY - 1)),
                  }}
                />
              ))}
            </div>

            <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className="bg-primary"
                style={{ width: `${totals.okRate}%` }}
              />
              <span
                className="bg-muted-foreground"
                style={{ width: `${totals.clientRate}%` }}
              />
              <span
                className="bg-destructive"
                style={{ width: `${totals.rate}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary" />
                2xx <span className="nums">{totals.okRate.toFixed(0)}%</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-muted-foreground" />
                4xx <span className="nums">{totals.clientRate.toFixed(1)}%</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-destructive" />
                5xx <span className="nums">{totals.rate.toFixed(1)}%</span>
              </span>
            </div>

            <table className="mt-4 w-full table-fixed text-left">
              <colgroup>
                <col className="w-[62px]" />
                <col className="w-[56px]" />
                <col />
                <col className="w-[58px]" />
                <col className="w-[62px]" />
              </colgroup>
              <thead>
                <tr className="text-[11.5px] text-muted-foreground">
                  <th className="hidden pb-2 font-normal sm:table-cell">Time</th>
                  <th className="pb-2 font-normal">Method</th>
                  <th className="pb-2 font-normal">Route</th>
                  <th className="pb-2 font-normal">Status</th>
                  <th className="pb-2 text-right font-normal">Duration</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-[12px] text-muted-foreground"
                    >
                      Nothing in that range in the last minute. Raise the rate.
                    </td>
                  </tr>
                ) : null}
                {visibleRows.map((row, index) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedId(row.id)}
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedId(row.id);
                      }
                    }}
                    className={cn(
                      "cursor-pointer text-[12.5px] transition-colors",
                      index === 0 && "row-new",
                      selected?.id === row.id
                        ? "bg-muted/70"
                        : "hover:bg-muted/40",
                    )}
                  >
                    <td className="hidden py-2 text-[11.5px] text-muted-foreground nums sm:table-cell">
                      {row.clock}
                    </td>
                    <td className="py-2 pr-2 text-[11.5px] text-muted-foreground">
                      {row.method}
                    </td>
                    <td className="truncate py-2 pr-3">{row.route}</td>
                    <td className="py-2">
                      <span className="flex items-center gap-1.5 nums">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            dotClass(row.status),
                          )}
                        />
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2 text-right text-muted-foreground nums">
                      {row.ms} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* batch + event */}
          <div className="min-w-0 bg-muted/50 px-4 pb-5 pt-4 sm:px-5 lg:col-span-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[12.5px] text-muted-foreground">
                The batch, as it fills
              </p>
              <p className="text-[12.5px] text-muted-foreground nums">
                {state.pending} / {BATCH_SIZE}
              </p>
            </div>

            <div className="mt-2.5 grid grid-cols-10 gap-1" aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-5 rounded-[3px]",
                    index < filledCells ? "bg-primary" : "bg-foreground/10",
                  )}
                />
              ))}
            </div>

            <p className="mt-2.5 text-[11.5px] leading-5 text-muted-foreground">
              Fifty events leave the moment the batch fills. Whatever is waiting
              when the five-second timer fires goes in the same POST, so nothing
              sits longer than {FLUSH_SECONDS}s.
            </p>

            <label
              htmlFor="demo-rate"
              className="mt-5 flex items-baseline justify-between gap-3 text-[12.5px] text-muted-foreground"
            >
              <span>Requests per second</span>
              <output htmlFor="demo-rate" className="text-[13px] text-foreground nums">
                {rps}
                <span className="ml-1 text-[11.5px] text-muted-foreground">
                  next send in {nextFlush}s
                </span>
              </output>
            </label>
            <input
              id="demo-rate"
              type="range"
              min={1}
              max={60}
              step={1}
              value={rps}
              aria-valuetext={`${rps} requests per second`}
              onChange={(event) => setRps(Number(event.target.value))}
              className="mt-2 h-4 w-full cursor-pointer accent-primary"
            />

            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[12px] text-muted-foreground">
                  Event, trimmed
                </p>
                <p className="truncate text-[11.5px] text-muted-foreground nums">
                  {selected?.id}
                </p>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-background px-3 py-2.5 text-[11px] leading-[1.7] text-foreground">
                <code>{eventJson}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
