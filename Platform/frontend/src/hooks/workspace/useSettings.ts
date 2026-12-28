import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectKeys } from "@/src/hooks/useProjects";
import { overviewKeys } from "@/src/hooks/workspace/useOverview";
import {
    deleteProject,
    getProjectSettings,
    regenerateProjectApiKey,
    updateProjectName,
} from "@/src/services/workspaceServices/settingsService";
import type { Project } from "@/src/types/project";
import type {
    RegeneratedApiKey,
    UpdateProjectNameInput,
} from "@/src/types/settings";

export const settingsKeys = {
    all: ["settings"] as const,
    project: (projectId: string) => [...settingsKeys.all, projectId] as const,
    general: (projectId: string) =>
        [...settingsKeys.project(projectId), "general"] as const,
};

export const useProjectSettings = (projectId: string) => {
    return useQuery<Project, string>({
        queryKey: settingsKeys.general(projectId),
        queryFn: () => getProjectSettings(projectId),
        enabled: Boolean(projectId),
    });
};

export const useUpdateProjectName = (projectId: string) => {
    const queryClient = useQueryClient();

    return useMutation<Project, string, UpdateProjectNameInput>({
        mutationFn: (data) => updateProjectName(projectId, data),
        onSuccess: (project) => {
            queryClient.setQueryData(settingsKeys.general(projectId), project);
            // The name and slug also appear in the workspace shell, the overview
            // and every page of the project list.
            queryClient.invalidateQueries({ queryKey: overviewKeys.all });
            queryClient.invalidateQueries({ queryKey: projectKeys.all });
        },
    });
};

export const useRegenerateApiKey = (projectId: string) => {
    const queryClient = useQueryClient();

    return useMutation<RegeneratedApiKey, string, void>({
        mutationFn: () => regenerateProjectApiKey(projectId),
        onSuccess: (result) => {
            queryClient.setQueryData<Project>(
                settingsKeys.general(projectId),
                (current) =>
                    current
                        ? { ...current, api_key_prefix: result.api_key_prefix }
                        : current,
            );
            // The prefix is also shown in the project list and overview empty state.
            queryClient.invalidateQueries({ queryKey: overviewKeys.all });
            queryClient.invalidateQueries({ queryKey: projectKeys.all });
        },
    });
};

export const useDeleteProject = (projectId: string) => {
    const queryClient = useQueryClient();

    return useMutation<string, string, void>({
        mutationFn: () => deleteProject(projectId),
        onSuccess: () => {
            // Drop every cached workspace view that belongs to the deleted project.
            queryClient.removeQueries({
                predicate: (query) => query.queryKey.includes(projectId),
            });
            queryClient.invalidateQueries({ queryKey: projectKeys.all });
        },
    });
};
