import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOverview } from "@/src/services/workspaceServices/overviewService";
import type { OverviewRange, OverviewResponse } from "@/src/types/overview";

export const overviewKeys = {
    all: ["overview"] as const,
    detail: (
        projectId: string,
        environmentId: string | null,
        range: OverviewRange,
    ) => [...overviewKeys.all, projectId, environmentId, range] as const,
};

export const useOverview = (
    projectId: string,
    environmentId: string | null | undefined,
    range: OverviewRange = "24h",
) => {
    return useQuery<OverviewResponse, string>({
        queryKey: overviewKeys.detail(projectId, environmentId ?? null, range),
        queryFn: () => getOverview(projectId, environmentId ?? "", range),
        enabled: Boolean(projectId && environmentId),
        // Keep the previous range/cards on screen while a new range loads.
        placeholderData: keepPreviousData,
    });
};
