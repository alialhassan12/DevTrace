import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOverview } from "@/src/services/workspaceServices/overviewService";
import type { Environment } from "@/src/types/environment";
import type { OverviewRange, OverviewResponse } from "@/src/types/overview";

export const overviewKeys = {
    all: ["overview"] as const,
    detail: (
        projectId: string,
        environment: Environment,
        range: OverviewRange,
    ) => [...overviewKeys.all, projectId, environment, range] as const,
};

export const useOverview = (
    projectId: string,
    environment: Environment = "development",
    range: OverviewRange = "24h",
) => {
    return useQuery<OverviewResponse, string>({
        queryKey: overviewKeys.detail(projectId, environment, range),
        queryFn: () => getOverview(projectId, environment, range),
        enabled: Boolean(projectId),
        // Keep the previous range/cards on screen while a new range loads.
        placeholderData: keepPreviousData,
    });
};
