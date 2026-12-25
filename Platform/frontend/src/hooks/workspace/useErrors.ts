import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    getError,
    getErrors,
} from "@/src/services/workspaceServices/errorsService";
import type { Environment } from "@/src/types/environment";
import type { ErrorDetail, ErrorListItem } from "@/src/types/error";
import type { OverviewRange } from "@/src/types/overview";
import type { Paginated } from "@/src/types/project";

/** Normalised filters in the query key, so undefined and "" never diverge. */
export type ErrorsQuery = {
    page: number;
    environment: Environment;
    range: OverviewRange;
    method: string | null;
    search: string | null;
};

export type UseErrorsParams = {
    page?: number;
    environment?: Environment;
    range?: OverviewRange;
    method?: string;
    search?: string;
};

export const errorsKeys = {
    all: ["errors"] as const,
    project: (projectId: string) => [...errorsKeys.all, projectId] as const,
    list: (projectId: string, query: ErrorsQuery) =>
        [...errorsKeys.project(projectId), "list", query] as const,
    detail: (projectId: string, eventId: string) =>
        [...errorsKeys.project(projectId), "detail", eventId] as const,
};

export const useErrors = (
    projectId: string,
    params: UseErrorsParams = {},
) => {
    const query: ErrorsQuery = {
        page: params.page ?? 1,
        environment: params.environment ?? "development",
        range: params.range ?? "24h",
        method: params.method?.trim() || null,
        search: params.search?.trim() || null,
    };

    return useQuery<Paginated<ErrorListItem>, string>({
        queryKey: errorsKeys.list(projectId, query),
        queryFn: () =>
            getErrors(
                projectId,
                query.page,
                query.environment,
                query.range,
                query.method ?? undefined,
                query.search ?? undefined,
            ),
        enabled: Boolean(projectId),
        // Keep the current page on screen while the next one loads.
        placeholderData: keepPreviousData,
    });
};

export const useError = (projectId: string, eventId: string | null) => {
    return useQuery<ErrorDetail, string>({
        queryKey: errorsKeys.detail(projectId, eventId ?? ""),
        queryFn: () => getError(projectId, eventId ?? ""),
        enabled: Boolean(projectId && eventId),
    });
};
