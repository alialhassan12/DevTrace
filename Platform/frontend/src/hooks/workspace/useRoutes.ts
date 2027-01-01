import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    getRoutes,
    getSummary,
} from "@/src/services/workspaceServices/routesService";
import type { OverviewRange } from "@/src/types/overview";
import type { Paginated } from "@/src/types/project";
import type { RouteListItem, RouteSort, RoutesSummary } from "@/src/types/route";

/** Normalised list filters in the query key, so undefined and "" never diverge. */
export type RoutesQuery = {
    page: number;
    environmentId: string | null;
    range: OverviewRange;
    method: string | null;
    search: string | null;
    sort: RouteSort;
};

export type RoutesSummaryQuery = {
    environmentId: string | null;
    range: OverviewRange;
    method: string | null;
    search: string | null;
};

export type UseGetRoutesParams = {
    page?: number;
    environmentId?: string | null;
    range?: OverviewRange;
    method?: string;
    search?: string;
    sort?: RouteSort;
};

export type UseGetSummaryParams = {
    environmentId?: string | null;
    range?: OverviewRange;
    method?: string;
    search?: string;
};

export const routesKeys = {
    all: ["routes"] as const,
    project: (projectId: string) => [...routesKeys.all, projectId] as const,
    list: (projectId: string, query: RoutesQuery) =>
        [...routesKeys.project(projectId), "list", query] as const,
    summary: (projectId: string, query: RoutesSummaryQuery) =>
        [...routesKeys.project(projectId), "summary", query] as const,
};

export const useGetRoutes = (
    projectId: string,
    params: UseGetRoutesParams = {},
) => {
    const query: RoutesQuery = {
        page: params.page ?? 1,
        environmentId: params.environmentId ?? null,
        range: params.range ?? "24h",
        method: params.method?.trim() || null,
        search: params.search?.trim() || null,
        sort: params.sort ?? "requests",
    };

    return useQuery<Paginated<RouteListItem>, string>({
        queryKey: routesKeys.list(projectId, query),
        queryFn: () =>
            getRoutes(
                projectId,
                query.page,
                query.environmentId ?? "",
                query.range,
                query.method ?? undefined,
                query.search ?? undefined,
                query.sort,
            ),
        enabled: Boolean(projectId && query.environmentId),
        // Keep the current page on screen while the next one loads.
        placeholderData: keepPreviousData,
    });
};

export const useGetSummary = (
    projectId: string,
    params: UseGetSummaryParams = {},
) => {
    const query: RoutesSummaryQuery = {
        environmentId: params.environmentId ?? null,
        range: params.range ?? "24h",
        method: params.method?.trim() || null,
        search: params.search?.trim() || null,
    };

    return useQuery<RoutesSummary, string>({
        queryKey: routesKeys.summary(projectId, query),
        queryFn: () =>
            getSummary(
                projectId,
                query.environmentId ?? "",
                query.range,
                query.method ?? undefined,
                query.search ?? undefined,
            ),
        enabled: Boolean(projectId && query.environmentId),
        // Page and sort changes never invalidate the summary key.
        placeholderData: keepPreviousData,
    });
};
