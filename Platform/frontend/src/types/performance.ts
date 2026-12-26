export const DISTRIBUTION_BUCKETS = [
    "0-100",
    "100-250",
    "250-500",
    "500-1000",
    "1000-3000",
    "3000+",
] as const;

export type DistributionBucket = (typeof DISTRIBUTION_BUCKETS)[number];

export const DISTRIBUTION_BUCKET_LABELS: Record<
    DistributionBucket,
    { short: string; full: string }
> = {
    "0-100": { short: "0-100", full: "0–100 ms" },
    "100-250": { short: "100-250", full: "100–250 ms" },
    "250-500": { short: "250-500", full: "250–500 ms" },
    "500-1000": { short: "500-1k", full: "500–1000 ms" },
    "1000-3000": { short: "1k-3k", full: "1–3 s" },
    "3000+": { short: "3s+", full: "3 s+" },
};

/** `GET /workspace/{projectId}/performance/summary` */
export interface PerformanceSummary {
    p50_ms: number | null;
    p95_ms: number | null;
    p99_ms: number | null;
    avg_ms: number | null;
    error_rate: number | null;
}

/** One time bucket from `GET /workspace/{projectId}/performance/trend`. */
export interface LatencyTrendPoint {
    bucket: string;
    requests: number;
    errors: number;
    p50_ms: number | null;
    p95_ms: number | null;
    p99_ms: number | null;
}

/** One fixed duration bucket from `GET /workspace/{projectId}/performance/distribution`. */
export interface LatencyDistributionBucket {
    duration_range: DistributionBucket;
    requests: number;
    percentage: number;
}

/** One row from `GET /workspace/{projectId}/performance/slowest-requests`. */
export interface SlowestRequest {
    id: string;
    event_id: string;
    request_id: string | null;
    received_at: string;
    route: string | null;
    path: string | null;
    method: string | null;
    status_code: number | null;
    duration_ms: number | null;
    outcome: string;
}

export function isDistributionBucket(value: unknown): value is DistributionBucket {
    return (
        typeof value === "string" &&
        (DISTRIBUTION_BUCKETS as readonly string[]).includes(value)
    );
}
