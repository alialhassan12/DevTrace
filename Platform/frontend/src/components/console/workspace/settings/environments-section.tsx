"use client";

import { Code2, Globe2, RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { OverviewCard } from "@/src/components/console/workspace/overview/overview-card";
import { useEnvironments } from "@/src/hooks/useEnvironment";
import {
    formatEnvironmentLabel,
    isProductionEnvironment,
} from "@/src/types/environment";
import { cn } from "@/lib/utils";

export function EnvironmentsSection({ projectId }: { projectId: string }) {
    const { data, isPending, isError, error, refetch, isFetching } =
        useEnvironments(projectId);
    const environments = data ?? [];

    return (
        <OverviewCard
            title="Environments"
            meta={
                data
                    ? `${environments.length} ${
                          environments.length === 1
                              ? "environment"
                              : "environments"
                      }`
                    : undefined
            }
        >
            {isPending ? <EnvironmentsSkeleton /> : null}

            {isError && !data ? (
                <div className="p-5">
                    <AuthNotice
                        tone="error"
                        title="Couldn't load environments"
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
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        {isFetching ? "Retrying…" : "Try again"}
                    </button>
                </div>
            ) : null}

            {isError && data ? (
                <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-destructive/[0.07] px-5 py-2.5 text-[12.5px]"
                >
                    <p className="min-w-0 text-foreground/75">
                        {"Couldn't refresh environments. "}
                        {error}
                    </p>
                    <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3",
                                isFetching && "animate-spin",
                            )}
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        Try again
                    </button>
                </div>
            ) : null}

            {data && environments.length === 0 ? (
                <div className="px-5 py-10 text-center">
                    <p className="text-[13.5px] font-medium">
                        No environments yet
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
                        Environments group traffic for this project. One will
                        be created automatically the next time the workspace
                        loads.
                    </p>
                </div>
            ) : null}

            {environments.length > 0 ? (
                <>
                    {isFetching ? (
                        <div
                            role="status"
                            className="border-b border-border px-5 py-2 text-[11.5px] text-muted-foreground"
                        >
                            Refreshing environments…
                        </div>
                    ) : null}
                    <ul className="divide-y divide-border">
                        {environments.map((environment) => {
                            const production =
                                isProductionEnvironment(environment);

                            return (
                                <li
                                    key={environment.id}
                                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
                                >
                                    <div className="flex min-w-0 items-start gap-3">
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-border/70",
                                                production
                                                    ? "bg-primary/20 text-foreground"
                                                    : "bg-muted text-muted-foreground",
                                            )}
                                        >
                                            {production ? (
                                                <Globe2
                                                    className="size-4"
                                                    strokeWidth={1.8}
                                                />
                                            ) : (
                                                <Code2
                                                    className="size-4"
                                                    strokeWidth={1.8}
                                                />
                                            )}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                                <p className="truncate text-[14px] font-medium leading-tight">
                                                    {formatEnvironmentLabel(
                                                        environment,
                                                    )}
                                                </p>
                                                {environment.is_default ? (
                                                    <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[10.5px] font-medium text-foreground">
                                                        Default
                                                    </span>
                                                ) : null}
                                            </div>
                                            <p className="mt-1 break-words text-[12.5px] leading-relaxed text-muted-foreground">
                                                {environment.description?.trim() ||
                                                    "No description provided."}
                                            </p>
                                        </div>
                                    </div>

                                    <code className="shrink-0 rounded-md bg-muted px-2 py-1 font-mono text-[11.5px] text-muted-foreground">
                                        /{environment.slug}
                                    </code>
                                </li>
                            );
                        })}
                    </ul>
                </>
            ) : null}
        </OverviewCard>
    );
}

function EnvironmentsSkeleton() {
    return (
        <div aria-hidden="true" className="divide-y divide-border">
            {[0, 1].map((row) => (
                <div
                    key={row}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div className="size-8 shrink-0 animate-pulse rounded-lg bg-muted" />
                        <div className="min-w-0 flex-1 space-y-2">
                            <div className="h-3 w-28 animate-pulse rounded-full bg-muted" />
                            <div className="h-2.5 w-48 max-w-full animate-pulse rounded-full bg-muted" />
                        </div>
                    </div>
                    <div className="h-6 w-20 shrink-0 animate-pulse rounded-md bg-muted" />
                </div>
            ))}
        </div>
    );
}
