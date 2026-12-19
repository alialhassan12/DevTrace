"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { WorkspaceShell } from "@/src/components/console/workspace/workspace-shell";
import { OverviewEmpty } from "@/src/components/console/workspace/overview/overview-empty";
import { OverviewKpis } from "@/src/components/console/workspace/overview/overview-kpis";
import { OverviewSkeleton } from "@/src/components/console/workspace/overview/overview-skeleton";
import { RangeTabs } from "@/src/components/console/workspace/overview/range-tabs";
import { RecentErrorsCard } from "@/src/components/console/workspace/overview/recent-errors-card";
import { RecentRequestsCard } from "@/src/components/console/workspace/overview/recent-requests-card";
import { SlowestRoutesCard } from "@/src/components/console/workspace/overview/slowest-routes-card";
import { useOverview } from "@/src/hooks/workspace/useOverview";
import { formatLastSeen } from "@/src/lib/format";
import type { OverviewRange } from "@/src/types/overview";
import { cn } from "@/lib/utils";

const INGEST_URL = `${(
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
).replace(/\/+$/, "")}/v1/ingest`;

export function OverviewScreen({ projectId }: { projectId: string }) {
    const [range, setRange] = useState<OverviewRange>("24h");
    const {
        data,
        isPending,
        isError,
        error,
        refetch,
        isFetching,
        isPlaceholderData,
    } = useOverview(projectId, range);

    const project = data?.project;
    const environment =
        data?.recent_requests.find((item) => item.environment)?.environment ??
        null;

    return (
        <WorkspaceShell
            projectId={projectId}
            projectName={project?.name}
            projectSlug={project?.slug}
            environment={environment}
            projectLoading={isPending}
        >
            <div className="shell flex-1 pb-16 pt-8 md:pt-10">
                <div className="frame">
                    {isPending ? <OverviewSkeleton /> : null}

                    {isError && !data ? (
                        <div className="max-w-xl">
                            <h1 className="text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
                                Overview
                            </h1>
                            <AuthNotice
                                tone="error"
                                title="Couldn't load this project"
                            >
                                {error}
                            </AuthNotice>
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => refetch()}
                                    disabled={isFetching}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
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
                                <Link
                                    href="/console"
                                    className="inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    All projects
                                </Link>
                            </div>
                        </div>
                    ) : null}

                    {data ? (
                        <>
                            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                                <div className="min-w-0">
                                    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                        <h1 className="truncate text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
                                            {data.project.name}
                                        </h1>
                                        {environment ? (
                                            <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground">
                                                {environment}
                                            </span>
                                        ) : null}
                                    </div>
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
                                        <span className="font-mono">
                                            /{data.project.slug}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="text-border"
                                        >
                                            |
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    "size-1.5 rounded-full",
                                                    data.project
                                                        .last_event_at
                                                        ? "bg-primary"
                                                        : "bg-muted-foreground/50",
                                                )}
                                            />
                                            {formatLastSeen(
                                                data.project.last_event_at,
                                            )}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="text-border"
                                        >
                                            |
                                        </span>
                                        <span>
                                            Overview · last {range}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    {data.project.last_event_at !== null ? (
                                        <RangeTabs
                                            value={range}
                                            onChange={setRange}
                                        />
                                    ) : null}
                                    <button
                                        type="button"
                                        onClick={() => refetch()}
                                        disabled={isFetching}
                                        className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-4 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-60"
                                    >
                                        <RefreshCw
                                            className={cn(
                                                "size-3.5",
                                                isFetching && "animate-spin",
                                            )}
                                            strokeWidth={2}
                                            aria-hidden="true"
                                        />
                                        {isFetching ? "Refreshing…" : "Refresh"}
                                    </button>
                                </div>
                            </div>

                            {isError ? (
                                <div
                                    role="status"
                                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-2.5 text-[12.5px]"
                                >
                                    <p className="min-w-0 text-foreground/75">
                                        {"Couldn't refresh the overview. "}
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

                            {data.project.last_event_at === null ? (
                                <OverviewEmpty
                                    project={data.project}
                                    ingestUrl={INGEST_URL}
                                />
                            ) : (
                                <>
                                    <div
                                        className={cn(
                                            "transition-opacity",
                                            isPlaceholderData && "opacity-70",
                                        )}
                                    >
                                        <OverviewKpis kpis={data.kpis} />
                                    </div>

                                    {data.kpis.requests === 0 ? (
                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-5 py-3.5 text-[12.5px] text-muted-foreground">
                                            <p>
                                                No requests in the last {range}.
                                                Recent activity below is the
                                                latest across the whole project.
                                            </p>
                                            {range !== "30d" ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setRange("30d")
                                                    }
                                                    className="inline-flex h-8 shrink-0 items-center rounded-full bg-foreground px-3.5 text-[12px] font-medium text-background transition-colors hover:bg-foreground/90"
                                                >
                                                    Widen to 30d
                                                </button>
                                            ) : null}
                                        </div>
                                    ) : null}

                                    <div className="mt-5 grid gap-5 lg:grid-cols-12">
                                        <SlowestRoutesCard
                                            routes={data.slowest_routes}
                                        />
                                        <RecentErrorsCard
                                            errors={data.recent_errors}
                                        />
                                        <RecentRequestsCard
                                            requests={data.recent_requests}
                                        />
                                    </div>
                                </>
                            )}
                        </>
                    ) : null}
                </div>
            </div>
        </WorkspaceShell>
    );
}
