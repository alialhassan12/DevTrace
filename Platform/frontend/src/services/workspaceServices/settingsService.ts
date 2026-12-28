import { apiMessage } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import type { Project } from "@/src/types/project";
import type {
    ProjectSettingsResponse,
    RegeneratedApiKey,
    UpdateProjectNameInput,
} from "@/src/types/settings";

export const getProjectSettings = async (
    projectId: string,
): Promise<Project> => {
    try {
        const response = await axiosInstance.get<ProjectSettingsResponse>(
            `/workspace/${projectId}/settings`,
        );

        return response.data.project;
    } catch (error) {
        throw apiMessage(error, "Could not load the project settings.");
    }
};

export const updateProjectName = async (
    projectId: string,
    data: UpdateProjectNameInput,
): Promise<Project> => {
    try {
        const response = await axiosInstance.put<ProjectSettingsResponse>(
            `/workspace/${projectId}/settings/update-name`,
            data,
        );

        return response.data.project;
    } catch (error) {
        throw apiMessage(error, "Could not update the project name.");
    }
};

export const regenerateProjectApiKey = async (
    projectId: string,
): Promise<RegeneratedApiKey> => {
    try {
        const response = await axiosInstance.put<{
            api_key?: unknown;
            api_key_prefix?: unknown;
        }>(`/workspace/${projectId}/settings/api-key/regenerate`);

        const apiKey = response.data?.api_key;
        if (typeof apiKey !== "string" || apiKey.length === 0) {
            throw new Error("The response did not include a new API key.");
        }

        // Older API builds only returned the key; its prefix is the part before the dot.
        const apiKeyPrefix =
            typeof response.data?.api_key_prefix === "string" &&
            response.data.api_key_prefix.length > 0
                ? response.data.api_key_prefix
                : (apiKey.split(".")[0] ?? "");

        return {
            api_key: apiKey,
            api_key_prefix: apiKeyPrefix,
        };
    } catch (error) {
        throw apiMessage(error, "Could not regenerate the API key.");
    }
};

export const deleteProject = async (projectId: string): Promise<string> => {
    try {
        const response = await axiosInstance.delete<{ message?: unknown }>(
            `/workspace/${projectId}/settings/project/delete`,
        );

        return typeof response.data?.message === "string"
            ? response.data.message
            : "Project deleted successfully";
    } catch (error) {
        throw apiMessage(error, "Could not delete the project.");
    }
};
