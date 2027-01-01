import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    getPerformanceDistribution,
    getPerformanceSummary,
    getPerformanceTrend,
    getSlowestRequests,
} from "@/src/services/workspaceServices/performanceService";
import type { OverviewRange } from "@/src/types/overview";
import type {
    LatencyDistributionBucket,
    LatencyTrendPoint,
    PerformanceSummary,
    SlowestRequest,
} from "@/src/types/performance";

export type PerformanceQuery = {
    environmentId: string | null;
    range: OverviewRange;
};

export type UsePerformanceParams = {
    environmentId?: string | null;
    range?: OverviewRange;
};

export const performanceKeys = {
    all: ["performance"] as const,
    project: (projectId: string) =>
        [...performanceKeys.all, projectId] as const,
    summary: (projectId: string, query: PerformanceQuery) =>
        [...performanceKeys.project(projectId), "summary", query] as const,
    trend: (projectId: string, query: PerformanceQuery) =>
        [...performanceKeys.project(projectId), "trend", query] as const,
    distribution: (projectId: string, query: PerformanceQuery) =>
        [...performanceKeys.project(projectId), "distribution", query] as const,
    slowestRequests: (projectId: string, query: PerformanceQuery) =>
        [
            ...performanceKeys.project(projectId),
            "slowest-requests",
            query,
        ] as const,
};

function normaliseQuery(params: UsePerformanceParams = {}): PerformanceQuery {
    return {
        environmentId: params.environmentId ?? null,
        range: params.range ?? "24h",
    };
}

export const usePerformanceSummary = (
    projectId: string,
    params: UsePerformanceParams = {},
) => {
    const query = normaliseQuery(params);

    return useQuery<PerformanceSummary, string>({
        queryKey: performanceKeys.summary(projectId, query),
        queryFn: () =>
            getPerformanceSummary(
                projectId,
                query.environmentId ?? "",
                query.range,
            ),
        enabled: Boolean(projectId && query.environmentId),
        // Keep the previous range on screen while the next one loads.
        placeholderData: keepPreviousData,
    });
};

export const usePerformanceTrend = (
    projectId: string,
    params: UsePerformanceParams = {},
) => {
    const query = normaliseQuery(params);

    return useQuery<LatencyTrendPoint[], string>({
        queryKey: performanceKeys.trend(projectId, query),
        queryFn: () =>
            getPerformanceTrend(
                projectId,
                query.environmentId ?? "",
                query.range,
            ),
        enabled: Boolean(projectId && query.environmentId),
        placeholderData: keepPreviousData,
    });
};

export const usePerformanceDistribution = (
    projectId: string,
    params: UsePerformanceParams = {},
) => {
    const query = normaliseQuery(params);

    return useQuery<LatencyDistributionBucket[], string>({
        queryKey: performanceKeys.distribution(projectId, query),
        queryFn: () =>
            getPerformanceDistribution(
                projectId,
                query.environmentId ?? "",
                query.range,
            ),
        enabled: Boolean(projectId && query.environmentId),
        placeholderData: keepPreviousData,
    });
};

export const useSlowestRequests = (
    projectId: string,
    params: UsePerformanceParams = {},
) => {
    const query = normaliseQuery(params);

    return useQuery<SlowestRequest[], string>({
        queryKey: performanceKeys.slowestRequests(projectId, query),
        queryFn: () =>
            getSlowestRequests(
                projectId,
                query.environmentId ?? "",
                query.range,
            ),
        enabled: Boolean(projectId && query.environmentId),
        placeholderData: keepPreviousData,
    });
};

/** All four performance queries for one project/environment/range. */
export const usePerformance = (
    projectId: string,
    params: UsePerformanceParams = {},
) => {
    const query = normaliseQuery(params);
    const summary = usePerformanceSummary(projectId, query);
    const trend = usePerformanceTrend(projectId, query);
    const distribution = usePerformanceDistribution(projectId, query);
    const slowestRequests = useSlowestRequests(projectId, query);

    return { query, summary, trend, distribution, slowestRequests };
};
