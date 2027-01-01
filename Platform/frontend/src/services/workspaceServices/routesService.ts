import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { OverviewRange } from "@/src/types/overview";
import type { Paginated } from "@/src/types/project";
import type { RouteListItem, RouteSort, RoutesSummary } from "@/src/types/route";

export const getRoutes = async (
    projectId: string,
    page = 1,
    environmentId: string,
    range: OverviewRange = "24h",
    method?: string,
    search?: string,
    sort: RouteSort = "requests",
): Promise<Paginated<RouteListItem>> => {
    try {
        const response = await axiosInstance.get<{
            routes: Paginated<RouteListItem>;
        }>(`/workspace/${projectId}/routes`, {
            params: {
                page,
                environment_id: environmentId,
                range,
                method,
                search,
                sort,
            },
        });

        return response.data.routes;
    } catch (error) {
        throw apiMessage(error, "Could not load routes.");
    }
};

export const getSummary = async (
    projectId: string,
    environmentId: string,
    range: OverviewRange = "24h",
    method?: string,
    search?: string,
): Promise<RoutesSummary> => {
    try {
        const response = await axiosInstance.get<{
            summary: RoutesSummary;
        }>(`/workspace/${projectId}/routes/summary`, {
            params: {
                environment_id: environmentId,
                range,
                method,
                search,
            },
        });

        return response.data.summary;
    } catch (error) {
        throw apiMessage(error, "Could not load the route summary.");
    }
};
