export const OVERVIEW_RANGES = ["1h", "24h", "7d", "30d"] as const;

export type OverviewRange = (typeof OVERVIEW_RANGES)[number];

export interface OverviewProject {
    id: string;
    name: string;
    slug: string;
    api_key_prefix: string;
    is_active: boolean;
    created_at: string | null;
    last_event_at: string | null;
}

export interface OverviewKpis {
    requests: number;
    errors: number;
    aborted: number;
    error_rate: number;
    throughput_per_min: number;
    p50_ms: number | null;
    p95_ms: number | null;
    p99_ms: number | null;
}

export interface SlowestRoute {
    route: string | null;
    requests: number;
    errors: number;
    error_rate: number;
    p95_ms: number | null;
}

export interface RecentError {
    event_id: string;
    received_at: string;
    method: string;
    path: string;
    route: string;
    status_code: number | null;
    duration_ms: number | null;
    outcome: string;
    error_name: string | null;
    error_message: string | null;
}

export interface RecentRequest {
    event_id: string;
    received_at: string;
    occurred_at: string;
    method: string;
    path: string;
    route: string | null;
    status_code: number | null;
    duration_ms: number | null;
    outcome: string;
    environment: string | null;
    has_error: boolean;
}

/** `GET /workspace/{projectId}/overview` */
export interface OverviewResponse {
    project: OverviewProject;
    range: OverviewRange;
    from: string;
    to: string;
    kpis: OverviewKpis;
    slowest_routes: SlowestRoute[];
    recent_errors: RecentError[];
    recent_requests: RecentRequest[];
}
