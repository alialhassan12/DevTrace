import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { OverviewRange } from "@/src/types/overview";
import type { Paginated } from "@/src/types/project";
import type {
    RequestDetail,
    RequestListItem,
    RequestOutcome,
    RequestStatusClass,
} from "@/src/types/request";

export const getRequests = async (
    projectId: string,
    page = 1,
    environmentId: string,
    range: OverviewRange = "24h",
    method?: string,
    statusCode?: RequestStatusClass,
    outcome?: RequestOutcome,
    route?: string,
): Promise<Paginated<RequestListItem>> => {
    try {
        const response = await axiosInstance.get<{
            requests: Paginated<RequestListItem>;
        }>(`/workspace/${projectId}/requests`, {
            params: {
                page,
                environment_id: environmentId,
                range,
                method,
                class: statusCode,
                outcome,
                route,
            },
        });

        return response.data.requests;
    } catch (error) {
        throw apiMessage(error, "Could not load requests.");
    }
};

export const getRequest = async (
    projectId: string,
    eventId: string,
): Promise<RequestDetail> => {
    try {
        const response = await axiosInstance.get<{ request: RequestDetail }>(
            `/workspace/${projectId}/requests/${eventId}`,
        );

        return response.data.request;
    } catch (error) {
        throw apiMessage(error, "Could not load this request.");
    }
};
