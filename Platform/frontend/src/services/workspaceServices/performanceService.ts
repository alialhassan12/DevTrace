import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { OverviewRange } from "@/src/types/overview";
import {
    DISTRIBUTION_BUCKETS,
    isDistributionBucket,
    type LatencyDistributionBucket,
    type LatencyTrendPoint,
    type PerformanceSummary,
    type SlowestRequest,
} from "@/src/types/performance";

interface RawSummary {
    p50_ms?: unknown;
    p95_ms?: unknown;
    p99_ms?: unknown;
    avg_ms?: unknown;
    error_rate?: unknown;
}

interface RawTrendPoint {
    bucket?: unknown;
    requests?: unknown;
    errors?: unknown;
    p50_ms?: unknown;
    p95_ms?: unknown;
    p99_ms?: unknown;
}

interface RawDistributionBucket {
    duration_range?: unknown;
    requests?: unknown;
    percentage?: unknown;
}

interface RawSlowestRequest {
    id?: unknown;
    event_id?: unknown;
    request_id?: unknown;
    received_at?: unknown;
    route?: unknown;
    path?: unknown;
    method?: unknown;
    status_code?: unknown;
    duration_ms?: unknown;
    outcome?: unknown;
}

/** PostgreSQL numeric/bigint aggregates can arrive as strings. */
const toNumber = (value: unknown): number | null => {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : null;
    }

    if (typeof value === "string" && value.trim() !== "") {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }

    return null;
};

const toCount = (value: unknown) => toNumber(value) ?? 0;

const toNullableString = (value: unknown) =>
    typeof value === "string" ? value : null;

export const getPerformanceSummary = async (
    projectId: string,
    environmentId: string,
    range: OverviewRange = "24h",
): Promise<PerformanceSummary> => {
    try {
        const response = await axiosInstance.get<{
            performance_summary?: RawSummary | null;
        }>(`/workspace/${projectId}/performance/summary`, {
            params: { environment_id: environmentId, range },
        });
        const summary = response.data?.performance_summary ?? {};

        return {
            p50_ms: toNumber(summary.p50_ms),
            p95_ms: toNumber(summary.p95_ms),
            p99_ms: toNumber(summary.p99_ms),
            avg_ms: toNumber(summary.avg_ms),
            error_rate: toNumber(summary.error_rate),
        };
    } catch (error) {
        throw apiMessage(error, "Could not load the performance summary.");
    }
};

export const getPerformanceTrend = async (
    projectId: string,
    environmentId: string,
    range: OverviewRange = "24h",
): Promise<LatencyTrendPoint[]> => {
    try {
        const response = await axiosInstance.get<{
            performance_trend?: RawTrendPoint[] | null;
        }>(`/workspace/${projectId}/performance/trend`, {
            params: { environment_id: environmentId, range },
        });
        const rows = Array.isArray(response.data?.performance_trend)
            ? response.data.performance_trend
            : [];

        return rows.flatMap((row) => {
            if (typeof row.bucket !== "string") return [];

            return [
                {
                    bucket: row.bucket,
                    requests: toCount(row.requests),
                    errors: toCount(row.errors),
                    p50_ms: toNumber(row.p50_ms),
                    p95_ms: toNumber(row.p95_ms),
                    p99_ms: toNumber(row.p99_ms),
                },
            ];
        });
    } catch (error) {
        throw apiMessage(error, "Could not load the latency trend.");
    }
};

export const getPerformanceDistribution = async (
    projectId: string,
    environmentId: string,
    range: OverviewRange = "24h",
): Promise<LatencyDistributionBucket[]> => {
    try {
        const response = await axiosInstance.get<{
            performance_distribution?: RawDistributionBucket[] | null;
        }>(`/workspace/${projectId}/performance/distribution`, {
            params: { environment_id: environmentId, range },
        });
        const rows = Array.isArray(response.data?.performance_distribution)
            ? response.data.performance_distribution
            : [];

        const byBucket = new Map<
            LatencyDistributionBucket["duration_range"],
            { requests: number; percentage: number }
        >();

        for (const row of rows) {
            if (!isDistributionBucket(row.duration_range)) continue;

            byBucket.set(row.duration_range, {
                requests: toCount(row.requests),
                percentage: toNumber(row.percentage) ?? 0,
            });
        }

        // The API only returns populated buckets; fill every fixed bucket so
        // the histogram always shows the full duration scale.
        return DISTRIBUTION_BUCKETS.map((durationRange) => {
            const bucket = byBucket.get(durationRange);

            return {
                duration_range: durationRange,
                requests: bucket?.requests ?? 0,
                percentage: bucket?.percentage ?? 0,
            };
        });
    } catch (error) {
        throw apiMessage(error, "Could not load the latency distribution.");
    }
};

export const getSlowestRequests = async (
    projectId: string,
    environmentId: string,
    range: OverviewRange = "24h",
): Promise<SlowestRequest[]> => {
    try {
        const response = await axiosInstance.get<{
            slowest_requests?: RawSlowestRequest[] | null;
        }>(`/workspace/${projectId}/performance/slowest-requests`, {
            params: { environment_id: environmentId, range },
        });
        const rows = Array.isArray(response.data?.slowest_requests)
            ? response.data.slowest_requests
            : [];

        return rows.flatMap((row) => {
            if (typeof row.event_id !== "string") return [];

            return [
                {
                    id: typeof row.id === "string" ? row.id : row.event_id,
                    event_id: row.event_id,
                    request_id: toNullableString(row.request_id),
                    received_at:
                        typeof row.received_at === "string"
                            ? row.received_at
                            : "",
                    route: toNullableString(row.route),
                    path: toNullableString(row.path),
                    method: toNullableString(row.method),
                    status_code: toNumber(row.status_code),
                    duration_ms: toNumber(row.duration_ms),
                    outcome:
                        typeof row.outcome === "string"
                            ? row.outcome
                            : "completed",
                },
            ];
        });
    } catch (error) {
        throw apiMessage(error, "Could not load the slowest requests.");
    }
};
