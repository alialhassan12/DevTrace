"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { WorkspaceShell } from "@/src/components/console/workspace/workspace-shell";
import { RangeTabs } from "@/src/components/console/workspace/overview/range-tabs";
import { RequestDetailSheet } from "@/src/components/console/workspace/requests/request-detail-sheet";
import { RequestsEmpty } from "@/src/components/console/workspace/requests/requests-empty";
import { RequestsFilters } from "@/src/components/console/workspace/requests/requests-filters";
import { RequestsPagination } from "@/src/components/console/workspace/requests/requests-pagination";
import { RequestsSkeleton } from "@/src/components/console/workspace/requests/requests-skeleton";
import { RequestsTable } from "@/src/components/console/workspace/requests/requests-table";
import { useActiveEnvironment } from "@/src/hooks/useEnvironment";
import { useOverview } from "@/src/hooks/workspace/useOverview";
import { useRequests } from "@/src/hooks/workspace/useRequests";
import type { Environment } from "@/src/types/environment";
import type { OverviewRange } from "@/src/types/overview";
import type {
    RequestListItem,
    RequestOutcome,
    RequestStatusClass,
} from "@/src/types/request";
import { cn } from "@/lib/utils";

export function RequestsScreen({ projectId }: { projectId: string }) {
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
            <RequestsContent
                key={environmentId ?? "resolving-environment"}
                projectId={projectId}
                environment={environment}
                environmentId={environmentId}
                overviewQuery={overviewQuery}
            />
        </WorkspaceShell>
    );
}

function RequestsContent({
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
    const [page, setPage] = useState(1);
    const [method, setMethod] = useState("");
    const [statusClass, setStatusClass] = useState<RequestStatusClass | "">("");
    const [outcome, setOutcome] = useState<RequestOutcome | "">("");
    const [routeInput, setRouteInput] = useState("");
    const [routeFilter, setRouteFilter] = useState("");
    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const {
        data,
        isPending,
        isError,
        error,
        refetch,
        isFetching,
        isPlaceholderData,
    } = useRequests(projectId, {
        page,
        environmentId,
        range,
        method: method || undefined,
        statusCode: statusClass || undefined,
        outcome: outcome || undefined,
        route: routeFilter || undefined,
    });

    const project = overviewQuery.data?.project;

    const overviewPending = overviewQuery.isPending;
    const refreshing = isFetching || overviewQuery.isFetching;
    const hasActiveFilters = Boolean(
        method || statusClass || outcome || routeFilter,
    );

    const refresh = () => {
        refetch();
        if (overviewQuery.isError) {
            overviewQuery.refetch();
        }
    };

    const changeRange = (next: OverviewRange) => {
        setRange(next);
        setPage(1);
    };

    const changeMethod = (next: string) => {
        setMethod(next);
        setPage(1);
    };

    const changeStatusClass = (next: RequestStatusClass | "") => {
        setStatusClass(next);
        setPage(1);
    };

    const changeOutcome = (next: RequestOutcome | "") => {
        setOutcome(next);
        setPage(1);
    };

    const applyRoute = () => {
        setRouteFilter(routeInput.trim());
        setPage(1);
    };

    const clearFilters = () => {
        setMethod("");
        setStatusClass("");
        setOutcome("");
        setRouteInput("");
        setRouteFilter("");
        setPage(1);
    };

    const openRequest = (request: RequestListItem) => {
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
                                    Requests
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
                            <RangeTabs value={range} onChange={changeRange} />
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

                    {isPending ? <RequestsSkeleton /> : null}

                    {isError && !data ? (
                        <div className="mt-7 max-w-xl">
                            <AuthNotice
                                tone="error"
                                title="Couldn't load requests"
                            >
                                {error}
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
                    ) : null}

                    {data ? (
                        <>
                            <RequestsFilters
                                range={range}
                                method={method}
                                statusClass={statusClass}
                                outcome={outcome}
                                route={routeFilter}
                                routeInput={routeInput}
                                onMethodChange={changeMethod}
                                onStatusClassChange={changeStatusClass}
                                onOutcomeChange={changeOutcome}
                                onRouteInputChange={setRouteInput}
                                onApplyRoute={applyRoute}
                                onClear={clearFilters}
                            />

                            {isError ? (
                                <div
                                    role="status"
                                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-2.5 text-[12.5px]"
                                >
                                    <p className="min-w-0 text-foreground/75">
                                        {"Couldn't refresh requests. "}
                                        {error}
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

                            <div
                                className={cn(
                                    "transition-opacity",
                                    isPlaceholderData && "opacity-60",
                                )}
                            >
                                {data.data.length === 0 ? (
                                    <RequestsEmpty
                                        hasActiveFilters={hasActiveFilters}
                                        range={range}
                                        onClearFilters={clearFilters}
                                        onWidenRange={
                                            range !== "30d"
                                                ? () => changeRange("30d")
                                                : undefined
                                        }
                                    />
                                ) : (
                                    <>
                                        <div className="mt-4">
                                            <RequestsTable
                                                requests={data.data}
                                                onSelect={openRequest}
                                            />
                                        </div>
                                        <RequestsPagination
                                            page={data.current_page}
                                            lastPage={data.last_page}
                                            total={data.total}
                                            from={data.from}
                                            to={data.to}
                                            onPageChange={setPage}
                                            disabled={
                                                isFetching ||
                                                isPlaceholderData
                                            }
                                        />
                                    </>
                                )}
                            </div>
                        </>
                    ) : null}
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
