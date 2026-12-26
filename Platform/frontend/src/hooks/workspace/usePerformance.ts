import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    getPerformanceDistribution,
    getPerformanceSummary,
    getPerformanceTrend,
    getSlowestRequests,
} from "@/src/services/workspaceServices/performanceService";
import type { Environment } from "@/src/types/environment";
import type { OverviewRange } from "@/src/types/overview";
import type {
    LatencyDistributionBucket,
    LatencyTrendPoint,
    PerformanceSummary,
    SlowestRequest,
} from "@/src/types/performance";

export type PerformanceQuery = {
    environment: Environment;
    range: OverviewRange;
};

export type UsePerformanceParams = {
    environment?: Environment;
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
        environment: params.environment ?? "development",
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
            getPerformanceSummary(projectId, query.environment, query.range),
        enabled: Boolean(projectId),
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
            getPerformanceTrend(projectId, query.environment, query.range),
        enabled: Boolean(projectId),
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
                query.environment,
                query.range,
            ),
        enabled: Boolean(projectId),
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
            getSlowestRequests(projectId, query.environment, query.range),
        enabled: Boolean(projectId),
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
