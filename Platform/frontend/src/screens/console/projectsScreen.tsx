"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    FolderPlus,
    Plus,
    RefreshCw,
} from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { ConsoleHeader } from "@/src/components/console/console-header";
import { CreateProjectModal } from "@/src/components/console/create-project-modal";
import { useGetProjects } from "@/src/hooks/useProjects";
import { getDefaultEnvironment } from "@/src/types/environment";
import type { Project } from "@/src/types/project";
import { cn } from "@/lib/utils";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
});

/** Laravel sends microseconds; trim them so every engine parses the date. */
function formatDate(value: string) {
    const date = new Date(value.replace(/\.(\d{3})\d+/, ".$1"));
    return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

function StatusPill({ active }: { active: boolean }) {
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
                active
                    ? "bg-primary/20 text-foreground"
                    : "bg-muted text-muted-foreground",
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    "size-1.5 rounded-full",
                    active ? "bg-primary" : "bg-muted-foreground/60",
                )}
            />
            {active ? "Active" : "Inactive"}
        </span>
    );
}

function ProjectRow({ project }: { project: Project }) {
    const defaultEnvironment = getDefaultEnvironment(project.environments);
    const href = `/console/${project.id}/workspace/overview${
        defaultEnvironment
            ? `?environment_id=${encodeURIComponent(defaultEnvironment.id)}`
            : ""
    }`;

    return (
        <li>
            <Link
                href={href}
                className="grid grid-cols-1 gap-x-6 gap-y-2 px-4 py-4 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:grid-cols-[minmax(0,1fr)_13rem_7.5rem] sm:items-center sm:px-5"
            >
                <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-[15px] font-medium">
                            {project.name}
                        </p>
                        <StatusPill active={project.is_active} />
                    </div>
                    <p className="mt-1 truncate font-mono text-[12px] text-muted-foreground">
                        /{project.slug}
                    </p>
                </div>

                <code className="w-fit max-w-full truncate rounded-md bg-muted px-2 py-1 font-mono text-[12px] text-foreground/80">
                    {project.api_key_prefix}
                    <span className="text-muted-foreground">…</span>
                </code>

                <p className="nums text-[12.5px] text-muted-foreground sm:text-right">
                    {formatDate(project.created_at)}
                </p>
            </Link>
        </li>
    );
}

function ProjectsSkeleton() {
    return (
        <div
            className="mt-3 overflow-hidden rounded-2xl border border-border bg-card"
            aria-hidden="true"
        >
            {[0, 1, 2].map((row) => (
                <div
                    key={row}
                    className="flex items-center justify-between gap-6 border-b border-border px-5 py-5 last:border-b-0"
                >
                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3.5 w-40 animate-pulse rounded-full bg-muted" />
                        <div className="h-3 w-24 animate-pulse rounded-full bg-muted" />
                    </div>
                    <div className="hidden h-6 w-32 animate-pulse rounded-md bg-muted sm:block" />
                    <div className="h-3 w-20 animate-pulse rounded-full bg-muted" />
                </div>
            ))}
        </div>
    );
}

export function ProjectsScreen() {
    const [page, setPage] = useState(1);
    const [createOpen, setCreateOpen] = useState(false);

    const openCreate = useCallback(() => setCreateOpen(true), []);
    const closeCreate = useCallback(() => setCreateOpen(false), []);

    const { data, isPending, isError, error, refetch, isFetching } =
        useGetProjects(page);

    const projects = data?.data ?? [];
    const total = data?.total ?? 0;

    return (
        <div className="flex min-h-svh flex-col bg-background">
            <ConsoleHeader />

            <main className="flex-1">
                <div className="shell pb-16 pt-10 md:pt-14">
                    <div className="frame">
                        <div className="flex flex-wrap items-end justify-between gap-5">
                            <div className="min-w-0">
                                <h1 className="text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold leading-[1.04] tracking-[-0.03em]">
                                    Projects
                                </h1>
                                <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-foreground/70">
                                    One project per service. Each one gets an API
                                    key the SDK uses to send its events here.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={openCreate}
                                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
                            >
                                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                                New project
                            </button>
                        </div>

                        <div className="mt-9 flex items-baseline justify-between gap-4">
                            <h2 className="text-[13px] font-medium text-muted-foreground">
                                All projects
                            </h2>
                            {data ? (
                                <p className="nums text-[12.5px] text-muted-foreground">
                                    {total} {total === 1 ? "project" : "projects"}
                                </p>
                            ) : null}
                        </div>

                        {isPending ? <ProjectsSkeleton /> : null}

                        {isError && !data ? (
                            <div className="mt-3">
                                <AuthNotice
                                    tone="error"
                                    title="Couldn't load your projects"
                                >
                                    {error}
                                </AuthNotice>
                                <button
                                    type="button"
                                    onClick={() => refetch()}
                                    disabled={isFetching}
                                    className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                >
                                    <RefreshCw
                                        className="size-3.5"
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                    {isFetching ? "Retrying…" : "Try again"}
                                </button>
                            </div>
                        ) : null}

                        {data && projects.length === 0 ? (
                            <div className="mt-3 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
                                <span
                                    aria-hidden="true"
                                    className="mx-auto grid size-11 place-items-center rounded-full bg-primary/20"
                                >
                                    <FolderPlus
                                        className="size-5"
                                        strokeWidth={1.75}
                                    />
                                </span>
                                <h2 className="mt-4 text-[17px] font-medium">
                                    No projects yet
                                </h2>
                                <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-relaxed text-foreground/70">
                                    Create a project to get an API key and start
                                    sending requests to DevTrace.
                                </p>
                                <button
                                    type="button"
                                    onClick={openCreate}
                                    className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
                                >
                                    <Plus
                                        className="size-4"
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                    New project
                                </button>
                            </div>
                        ) : null}

                        {projects.length > 0 ? (
                            <>
                                <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-card">
                                    <div className="hidden grid-cols-[minmax(0,1fr)_13rem_7.5rem] gap-x-6 border-b border-border bg-muted/40 px-5 py-2.5 text-[12px] text-muted-foreground sm:grid">
                                        <span>Project</span>
                                        <span>API key</span>
                                        <span className="text-right">
                                            Created
                                        </span>
                                    </div>
                                    <ul className="divide-y divide-border">
                                        {projects.map((project) => (
                                            <ProjectRow
                                                key={project.id}
                                                project={project}
                                            />
                                        ))}
                                    </ul>
                                </div>

                                {data && data.last_page > 1 ? (
                                    <div className="mt-4 flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
                                        <p className="nums">
                                            Showing {data.from ?? 0}–
                                            {data.to ?? 0} of {data.total}
                                        </p>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPage((current) =>
                                                        Math.max(1, current - 1),
                                                    )
                                                }
                                                disabled={!data.prev_page_url || isFetching}
                                                className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-[12.5px] font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                                            >
                                                <ChevronLeft
                                                    className="size-3.5"
                                                    strokeWidth={2}
                                                    aria-hidden="true"
                                                />
                                                Previous
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPage((current) =>
                                                        current + 1,
                                                    )
                                                }
                                                disabled={!data.next_page_url || isFetching}
                                                className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-[12.5px] font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                                            >
                                                Next
                                                <ChevronRight
                                                    className="size-3.5"
                                                    strokeWidth={2}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </>
                        ) : null}
                    </div>
                </div>
            </main>

            {createOpen ? <CreateProjectModal onClose={closeCreate} /> : null}
        </div>
    );
}
