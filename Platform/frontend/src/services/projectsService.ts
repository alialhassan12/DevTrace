import axiosInstance from "../lib/axios";
import { apiMessage } from "../lib/api-error";
import type { createProjectFormData } from "../schemas/projects/createProjectSchema";
import type { CreatedProject, PaginatedProjects } from "../types/project";

export const createProject = async (
    data: createProjectFormData,
): Promise<CreatedProject> => {
    try {
        const response = await axiosInstance.post<{ project: CreatedProject }>(
            "/projects",
            data,
        );

        return response.data.project;
    } catch (error) {
        throw apiMessage(error, "Could not create the project.");
    }
};

export const getProjects = async (page = 1): Promise<PaginatedProjects> => {
    try {
        const response = await axiosInstance.get<{ projects: PaginatedProjects }>(
            "/projects",
            { params: { page } },
        );

        return response.data.projects;
    } catch (error) {
        throw apiMessage(error, "Could not load your projects.");
    }
};
