"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getEnvironments } from "@/src/services/environmentService";
import {
    findEnvironment,
    getDefaultEnvironment,
    parseEnvironmentId,
    type Environment,
} from "@/src/types/environment";

export const environmentKeys = {
    all: ["environments"] as const,
    project: (projectId: string) =>
        [...environmentKeys.all, projectId] as const,
};

export const useEnvironments = (
    projectId: string,
    options: { enabled?: boolean } = {},
) => {
    return useQuery<Environment[], string>({
        queryKey: environmentKeys.project(projectId),
        queryFn: () => getEnvironments(projectId),
        enabled: Boolean(projectId) && (options.enabled ?? true),
    });
};

/**
 * Resolves the active environment for a workspace URL. A missing or invalid
 * `environment_id` is replaced with the project's default environment, so
 * every workspace screen always has one selected.
 */
export const useActiveEnvironment = (projectId: string) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const query = useEnvironments(projectId);

    const environments = query.data ?? [];
    const requestedId = parseEnvironmentId(
        searchParams.get("environment_id"),
    );
    const matched = findEnvironment(environments, requestedId);
    const defaultEnvironment = getDefaultEnvironment(environments);
    const environment = matched ?? defaultEnvironment;
    const environmentId = environment?.id ?? null;

    const searchParamsString = searchParams.toString();
    const needsUrlSync = query.isSuccess && !matched && Boolean(defaultEnvironment);

    useEffect(() => {
        if (!needsUrlSync || !defaultEnvironment) return;

        const next = new URLSearchParams(searchParamsString);
        next.set("environment_id", defaultEnvironment.id);
        next.delete("environment");

        const hash = window.location.hash;
        router.replace(`${pathname}?${next.toString()}${hash}`, {
            scroll: false,
        });
    }, [
        defaultEnvironment,
        needsUrlSync,
        pathname,
        router,
        searchParamsString,
    ]);

    return {
        query,
        environments,
        environment,
        environmentId,
        requestedEnvironmentId: requestedId,
        isResolving: query.isPending && !environment,
        isError: query.isError,
        error: query.error,
        refetch: query.refetch,
        isFetching: query.isFetching,
    };
};
