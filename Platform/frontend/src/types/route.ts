export const ROUTE_SORTS = [
    "requests",
    "errors",
    "error_rate",
    "p95_ms",
    "last_seen",
] as const;

export type RouteSort = (typeof ROUTE_SORTS)[number];

/** One aggregated row from `GET /workspace/{projectId}/routes`. */
export interface RouteListItem {
    route: string | null;
    method: string | null;
    requests: number;
    errors: number;
    error_rate: number;
    aborted: number;
    p50_ms: number | null;
    p95_ms: number | null;
    p99_ms: number | null;
    last_seen_at: string | null;
}

export interface SlowestRouteSummary {
    route: string | null;
    method: string | null;
    p95_ms: number | null;
}

export interface HighestErrorRateSummary {
    route: string | null;
    method: string | null;
    error_rate: number | null;
}

/** `GET /workspace/{projectId}/routes/summary` */
export interface RoutesSummary {
    routes: number;
    requests: number;
    slowest_route: SlowestRouteSummary | null;
    highest_error_rate: HighestErrorRateSummary | null;
}
