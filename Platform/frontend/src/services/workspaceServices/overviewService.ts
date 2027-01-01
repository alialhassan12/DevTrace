import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { OverviewRange, OverviewResponse } from "@/src/types/overview";

export const getOverview = async (
    projectId: string,
    environmentId: string,
    range: OverviewRange = "24h",
): Promise<OverviewResponse> => {
    try {
        const response = await axiosInstance.get<OverviewResponse>(
            `/workspace/${projectId}/overview`,
            { params: { environment_id: environmentId, range } },
        );
        return response.data;
    } catch (error) {
        throw apiMessage(error, "Could not load the project overview.");
    }
};
