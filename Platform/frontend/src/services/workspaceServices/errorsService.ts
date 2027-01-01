import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { ErrorDetail, ErrorListItem } from "@/src/types/error";
import type { OverviewRange } from "@/src/types/overview";
import type { Paginated } from "@/src/types/project";

export const getErrors = async (
    projectId: string,
    page = 1,
    environmentId: string,
    range: OverviewRange = "24h",
    method?: string,
    search?: string,
): Promise<Paginated<ErrorListItem>> => {
    try {
        const response = await axiosInstance.get<{
            errors: Paginated<ErrorListItem>;
        }>(`/workspace/${projectId}/errors`, {
            params: {
                page,
                environment_id: environmentId,
                range,
                method,
                search,
            },
        });

        return response.data.errors;
    } catch (error) {
        throw apiMessage(error, "Could not load errors.");
    }
};

export const getError = async (
    projectId: string,
    eventId: string,
): Promise<ErrorDetail> => {
    try {
        const response = await axiosInstance.get<{ request: ErrorDetail }>(
            `/workspace/${projectId}/errors/${eventId}`,
        );

        return response.data.request;
    } catch (error) {
        throw apiMessage(error, "Could not load this error.");
    }
};
