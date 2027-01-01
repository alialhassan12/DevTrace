"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { WorkspaceShell } from "@/src/components/console/workspace/workspace-shell";
import { LatencyDistributionCard } from "@/src/components/console/workspace/performance/latency-distribution-chart";
import { LatencyTrendCard } from "@/src/components/console/workspace/performance/latency-trend-chart";
import {
    PerformanceSummaryCards,
    PerformanceSummarySkeleton,
} from "@/src/components/console/workspace/performance/performance-summary";
import { PerformancePanelError } from "@/src/components/console/workspace/performance/performance-states";
import { SlowestRequestsCard } from "@/src/components/console/workspace/performance/slowest-requests-card";
import { RangeTabs } from "@/src/components/console/workspace/overview/range-tabs";
import { RequestDetailSheet } from "@/src/components/console/workspace/requests/request-detail-sheet";
import { useActiveEnvironment } from "@/src/hooks/useEnvironment";
import { useOverview } from "@/src/hooks/workspace/useOverview";
import { usePerformance } from "@/src/hooks/workspace/usePerformance";
import type { Environment } from "@/src/types/environment";
import type { OverviewRange } from "@/src/types/overview";
import type { SlowestRequest } from "@/src/types/performance";
import { cn } from "@/lib/utils";

export function PerformanceScreen({ projectId }: { projectId: string }) {
    const { environment, environmentId } = useActiveEnvironment(projectId);
    const overviewQuery = useOverview(projectId, environmentId, "24h");
    const project = overviewQuery.data?.project;

    return (
        <WorkspaceShell
            projectId={projectId}
            projectName={project?.name}
            projectSlug={project?.slug}
            projectLoading={overviewQuery.isPending}
        >
            <PerformanceContent
                key={environmentId ?? "resolving-environment"}
                projectId={projectId}
                environment={environment}
                environmentId={environmentId}
                overviewQuery={overviewQuery}
            />
        </WorkspaceShell>
    );
}

function PerformanceContent({
    projectId,
    environment,
    environmentId,
    overviewQuery,
}: {
    projectId: string;
    environment: Environment | null;
    environmentId: string | null;
    overviewQuery: ReturnType<typeof useOverview>;
}) {
    const [range, setRange] = useState<OverviewRange>("24h");
    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const { summary, trend, distribution, slowestRequests } = usePerformance(
        projectId,
        { environmentId, range },
    );

    const project = overviewQuery.data?.project;
    const overviewPending = overviewQuery.isPending;

    const queries = [summary, trend, distribution, slowestRequests];
    const refreshing =
        queries.some((query) => query.isFetching) || overviewQuery.isFetching;
    const allSettled = queries.every((query) => !query.isPending);
    const hasAnyData = queries.some((query) => Boolean(query.data));
    const anyError = queries.some((query) => query.isError);
    const firstError = queries.find((query) => query.isError)?.error ?? null;
    const staleError =
        queries.find((query) => query.isError && Boolean(query.data))?.error ??
        null;
    const showFullError = allSettled && !hasAnyData && anyError;

    const refresh = () => {
        summary.refetch();
        trend.refetch();
        distribution.refetch();
        slowestRequests.refetch();
        if (overviewQuery.isError) overviewQuery.refetch();
    };

    const openRequest = (request: SlowestRequest) => {
        setSelectedEventId(request.event_id);
        setDetailOpen(true);
    };

    return (
        <>
            <div className="shell flex-1 pb-16 pt-8 md:pt-10">
                <div className="frame">
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                        <div className="min-w-0">
                            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                <h1 className="text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
                                    Performance
                                </h1>
                                {environment ? (
                                    <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground">
                                        {environment.slug}
                                    </span>
                                ) : null}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
                                {project ? (
                                    <>
                                        <span className="truncate font-medium text-foreground/80">
                                            {project.name}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="text-border"
                                        >
                                            |
                                        </span>
                                        <span className="font-mono">
                                            /{project.slug}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="text-border"
                                        >
                                            |
                                        </span>
                                    </>
                                ) : overviewPending ? (
                                    <>
                                        <span
                                            aria-hidden="true"
                                            className="inline-block h-3.5 w-40 animate-pulse rounded-full bg-muted"
                                        />
                                        <span
                                            aria-hidden="true"
                                            className="text-border"
                                        >
                                            |
                                        </span>
                                    </>
                                ) : null}
                                <span>Last {range}</span>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            <RangeTabs value={range} onChange={setRange} />
                            <button
                                type="button"
                                onClick={refresh}
                                disabled={refreshing}
                                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-4 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-60"
                            >
                                <RefreshCw
                                    className={cn(
                                        "size-3.5",
                                        refreshing && "animate-spin",
                                    )}
                                    strokeWidth={2}
                                    aria-hidden="true"
                                />
                                {refreshing ? "Refreshing…" : "Refresh"}
                            </button>
                        </div>
                    </div>

                    {showFullError ? (
                        <div className="mt-7 max-w-xl">
                            <AuthNotice
                                tone="error"
                                title="Couldn't load performance data"
                            >
                                {firstError ??
                                    "Could not load the performance data."}
                            </AuthNotice>
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={refresh}
                                    disabled={refreshing}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                >
                                    <RefreshCw
                                        className={cn(
                                            "size-3.5",
                                            refreshing && "animate-spin",
                                        )}
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                    {refreshing ? "Retrying…" : "Try again"}
                                </button>
                                <Link
                                    href="/console"
                                    className="inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    All projects
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <>
                            {staleError ? (
                                <div
                                    role="status"
                                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-2.5 text-[12.5px]"
                                >
                                    <p className="min-w-0 text-foreground/75">
                                        {
                                            "Couldn't refresh performance data. "
                                        }
                                        {staleError}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={refresh}
                                        disabled={refreshing}
                                        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                    >
                                        <RefreshCw
                                            className={cn(
                                                "size-3",
                                                refreshing && "animate-spin",
                                            )}
                                            strokeWidth={2}
                                            aria-hidden="true"
                                        />
                                        Try again
                                    </button>
                                </div>
                            ) : null}

                            {summary.data ? (
                                <PerformanceSummaryCards
                                    summary={summary.data}
                                    dimmed={summary.isPlaceholderData}
                                />
                            ) : summary.isPending ? (
                                <PerformanceSummarySkeleton />
                            ) : summary.isError ? (
                                <div className="mt-7 rounded-2xl border border-border bg-card">
                                    <PerformancePanelError
                                        title="Couldn't load the performance summary"
                                        message={summary.error}
                                        onRetry={() => summary.refetch()}
                                        isRetrying={summary.isFetching}
                                        className="min-h-[160px]"
                                    />
                                </div>
                            ) : null}

                            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                                <LatencyTrendCard
                                    points={trend.data}
                                    range={range}
                                    isPending={trend.isPending}
                                    isError={trend.isError}
                                    error={trend.error}
                                    isFetching={trend.isFetching}
                                    isPlaceholderData={trend.isPlaceholderData}
                                    onRetry={() => trend.refetch()}
                                />
                                <LatencyDistributionCard
                                    buckets={distribution.data}
                                    range={range}
                                    isPending={distribution.isPending}
                                    isError={distribution.isError}
                                    error={distribution.error}
                                    isFetching={distribution.isFetching}
                                    isPlaceholderData={
                                        distribution.isPlaceholderData
                                    }
                                    onRetry={() => distribution.refetch()}
                                />
                            </div>

                            <SlowestRequestsCard
                                requests={slowestRequests.data}
                                range={range}
                                isPending={slowestRequests.isPending}
                                isError={slowestRequests.isError}
                                error={slowestRequests.error}
                                isFetching={slowestRequests.isFetching}
                                isPlaceholderData={
                                    slowestRequests.isPlaceholderData
                                }
                                onRetry={() => slowestRequests.refetch()}
                                onSelect={openRequest}
                            />
                        </>
                    )}
                </div>
            </div>

            <RequestDetailSheet
                projectId={projectId}
                eventId={selectedEventId}
                open={detailOpen}
                onClose={() => setDetailOpen(false)}
            />
        </>
    );
}
