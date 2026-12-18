import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOverview } from "@/src/services/workspaceServices/overviewService";
import type { OverviewRange, OverviewResponse } from "@/src/types/overview";

export const overviewKeys = {
    all: ["overview"] as const,
    detail: (projectId: string, range: OverviewRange) =>
        [...overviewKeys.all, projectId, range] as const,
};

export const useOverview = (
    projectId: string,
    range: OverviewRange = "24h",
) => {
    return useQuery<OverviewResponse, string>({
        queryKey: overviewKeys.detail(projectId, range),
        queryFn: () => getOverview(projectId, range),
        enabled: Boolean(projectId),
        // Keep the previous range/cards on screen while a new range loads.
        placeholderData: keepPreviousData,
    });
};
