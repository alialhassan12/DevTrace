"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronsUpDown, FolderKanban, Loader2 } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
} from "@/components/ui/select";
import { useGetProjects } from "@/src/hooks/useProjects";
import {
    getDefaultEnvironment,
    type Environment,
} from "@/src/types/environment";
import { cn } from "@/lib/utils";

type ProjectOption = {
    id: string;
    name: string;
    slug: string | null;
    is_active?: boolean;
    environments: Environment[];
};

export default function ProjectSelector({
    projectId,
    projectName,
    projectSlug,
    onNavigate,
}: {
    projectId: string;
    projectName?: string;
    projectSlug?: string;
    onNavigate?: () => void;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const { data, isPending, isError } = useGetProjects(1);

    const projects = data?.data ?? [];
    const currentProject = projects.find((project) => project.id === projectId);
    const fallbackName = projectName ?? currentProject?.name ?? "Workspace";
    const fallbackSlug = projectSlug ?? currentProject?.slug ?? null;
    const hasCurrentFallback = Boolean(
        projectName || projectSlug || currentProject,
    );

    const items: ProjectOption[] = projects.map((project) => ({
        id: project.id,
        name: project.name,
        slug: project.slug,
        is_active: project.is_active,
        environments: project.environments ?? [],
    }));

    if (!items.some((item) => item.id === projectId) && hasCurrentFallback) {
        items.unshift({
            id: projectId,
            name: fallbackName,
            slug: fallbackSlug,
            is_active: true,
            environments: [],
        });
    }

    const active = items.find((item) => item.id === projectId);
    const activeName = active?.name ?? fallbackName;
    const activeSlug = active?.slug ?? fallbackSlug;

    const handleValueChange = (nextProjectId: string) => {
        if (nextProjectId === projectId) return;

        const section =
            pathname.match(/^\/console\/[^/]+\/workspace(\/.*)?$/)?.[1] ??
            "/overview";
        const nextProject = items.find(
            (item) => item.id === nextProjectId,
        );
        const nextDefaultEnvironment = getDefaultEnvironment(
            nextProject?.environments,
        );
        const params = new URLSearchParams(searchParams.toString());
        params.delete("environment");
        params.delete("environment_id");

        if (nextDefaultEnvironment) {
            params.set("environment_id", nextDefaultEnvironment.id);
        }

        const query = params.toString();
        const hash = window.location.hash;

        router.push(
            `/console/${encodeURIComponent(nextProjectId)}/workspace${section}${query ? `?${query}` : ""}${hash}`,
            { scroll: false },
        );
        onNavigate?.();
    };

    return (
        <Select value={projectId} onValueChange={handleValueChange}>
            <SelectTrigger
                aria-label="Project"
                title={`Project: ${activeName}`}
                className="h-auto w-full min-w-0 gap-2.5 rounded-none border-transparent bg-transparent px-2 py-5 text-left shadow-none hover:bg-sidebar-accent focus-visible:ring-3 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:py-0 group-data-[collapsible=icon]:hover:bg-transparent [&>svg:last-child]:hidden"
            >
                <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
                >
                    {isPending ? (
                        <Loader2
                            className="size-4 animate-spin"
                            strokeWidth={2}
                        />
                    ) : (
                        <FolderKanban className="size-4" strokeWidth={1.9} />
                    )}
                </span>
                <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                    <span className="block truncate text-[14px] font-semibold leading-tight tracking-tight">
                        {activeName}
                    </span>
                    {activeSlug ? (
                        <span className="mt-1 block truncate text-[11.5px] leading-tight text-muted-foreground">
                            /{activeSlug}
                        </span>
                    ) : null}
                </span>
                <ChevronsUpDown
                    className="size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
                    strokeWidth={1.75}
                    aria-hidden="true"
                />
            </SelectTrigger>

            <SelectContent position="popper" sideOffset={6}>
                {isPending ? (
                    <div className="flex items-center gap-2 px-2 py-2 text-[11.5px] text-muted-foreground">
                        <Loader2
                            className="size-3.5 animate-spin"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        Loading projects…
                    </div>
                ) : null}

                {isError ? (
                    <div className="px-2 py-2 text-[11.5px] text-destructive">
                        Couldn&apos;t load projects.
                    </div>
                ) : null}

                <SelectGroup>
                    {items.map((item) => (
                        <SelectItem
                            key={item.id}
                            value={item.id}
                            className="rounded-lg py-2 pl-2"
                        >
                            <span className="flex min-w-0 items-center gap-2.5">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "grid size-6 shrink-0 place-items-center rounded-md font-mono text-[10px] font-semibold uppercase",
                                        item.id === projectId
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-muted text-muted-foreground",
                                    )}
                                >
                                    {item.name.charAt(0).toUpperCase() || "P"}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[12.5px] font-medium leading-tight">
                                        {item.name}
                                    </span>
                                    {item.slug ? (
                                        <span className="mt-0.5 block truncate font-mono text-[10.5px] leading-tight text-muted-foreground">
                                            /{item.slug}
                                        </span>
                                    ) : null}
                                </span>
                                {item.is_active === false ? (
                                    <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                        Inactive
                                    </span>
                                ) : null}
                            </span>
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
