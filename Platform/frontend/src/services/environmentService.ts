import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { Environment } from "@/src/types/environment";

export const getEnvironments = async (
    projectId: string,
): Promise<Environment[]> => {
    try {
        const response = await axiosInstance.get<{
            environments: Environment[];
        }>(`/workspace/${projectId}/environments`);

        return Array.isArray(response.data?.environments)
            ? response.data.environments
            : [];
    } catch (error) {
        throw apiMessage(error, "Could not load the project environments.");
    }
};
