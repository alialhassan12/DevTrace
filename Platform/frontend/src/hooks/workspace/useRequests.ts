import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    getRequest,
    getRequests,
} from "@/src/services/workspaceServices/requestsService";
import type { Environment } from "@/src/types/environment";
import type { OverviewRange } from "@/src/types/overview";
import type { Paginated } from "@/src/types/project";
import type {
    RequestDetail,
    RequestListItem,
    RequestOutcome,
    RequestStatusClass,
} from "@/src/types/request";

/** Normalised filters in the query key, so undefined and "" never diverge. */
export type RequestsQuery = {
    page: number;
    environment: Environment;
    range: OverviewRange;
    method: string | null;
    statusClass: RequestStatusClass | null;
    outcome: RequestOutcome | null;
    route: string | null;
};

export type UseRequestsParams = {
    page?: number;
    environment?: Environment;
    range?: OverviewRange;
    method?: string;
    statusCode?: RequestStatusClass;
    outcome?: RequestOutcome;
    route?: string;
};

export const requestsKeys = {
    all: ["requests"] as const,
    project: (projectId: string) =>
        [...requestsKeys.all, projectId] as const,
    list: (projectId: string, query: RequestsQuery) =>
        [...requestsKeys.project(projectId), "list", query] as const,
    detail: (projectId: string, eventId: string) =>
        [...requestsKeys.project(projectId), "detail", eventId] as const,
};

export const useRequests = (
    projectId: string,
    params: UseRequestsParams = {},
) => {
    const query: RequestsQuery = {
        page: params.page ?? 1,
        environment: params.environment ?? "development",
        range: params.range ?? "24h",
        method: params.method?.trim() || null,
        statusClass: params.statusCode ?? null,
        outcome: params.outcome ?? null,
        route: params.route?.trim() || null,
    };

    return useQuery<Paginated<RequestListItem>, string>({
        queryKey: requestsKeys.list(projectId, query),
        queryFn: () =>
            getRequests(
                projectId,
                query.page,
                query.environment,
                query.range,
                query.method ?? undefined,
                query.statusClass ?? undefined,
                query.outcome ?? undefined,
                query.route ?? undefined,
            ),
        enabled: Boolean(projectId),
        // Keep the current page on screen while the next one loads.
        placeholderData: keepPreviousData,
    });
};

export const useRequest = (projectId: string, eventId: string | null) => {
    return useQuery<RequestDetail, string>({
        queryKey: requestsKeys.detail(projectId, eventId ?? ""),
        queryFn: () => getRequest(projectId, eventId ?? ""),
        enabled: Boolean(projectId && eventId),
    });
};
