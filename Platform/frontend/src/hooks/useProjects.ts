import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import type { createProjectFormData } from "../schemas/projects/createProjectSchema";
import { createProject, getProjects } from "../services/projectsService";
import type { CreatedProject, PaginatedProjects } from "../types/project";

export const projectKeys = {
    all: ["projects"] as const,
    list: (page: number) => [...projectKeys.all, "list", page] as const,
};

export const useCreateProject = () => {
    const queryClient = useQueryClient();

    return useMutation<CreatedProject, string, createProjectFormData>({
        mutationFn: (data) => createProject(data),
        onSuccess: () => {
            // Every page of the list is stale once a project is added.
            queryClient.invalidateQueries({ queryKey: projectKeys.all });
        },
    });
};

export const useGetProjects = (page = 1) => {
    return useQuery<PaginatedProjects, string>({
        queryKey: projectKeys.list(page),
        queryFn: () => getProjects(page),
        // Keep the current page on screen while the next one loads.
        placeholderData: keepPreviousData,
    });
};
