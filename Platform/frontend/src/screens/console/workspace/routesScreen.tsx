"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { WorkspaceShell } from "@/src/components/console/workspace/workspace-shell";
import { RangeTabs } from "@/src/components/console/workspace/overview/range-tabs";
import { RoutesEmpty } from "@/src/components/console/workspace/routes/routes-empty";
import { RoutesFilters } from "@/src/components/console/workspace/routes/routes-filters";
import { RoutesPagination } from "@/src/components/console/workspace/routes/routes-pagination";
import { RoutesSkeleton } from "@/src/components/console/workspace/routes/routes-skeleton";
import {
    RoutesSummary,
    RoutesSummarySkeleton,
} from "@/src/components/console/workspace/routes/routes-summary";
import { RoutesTable } from "@/src/components/console/workspace/routes/routes-table";
import { useActiveEnvironment } from "@/src/hooks/useEnvironment";
import { useOverview } from "@/src/hooks/workspace/useOverview";
import { useGetRoutes, useGetSummary } from "@/src/hooks/workspace/useRoutes";
import type { Environment } from "@/src/types/environment";
import type { OverviewRange } from "@/src/types/overview";
import type { RouteSort } from "@/src/types/route";
import { cn } from "@/lib/utils";

export function RoutesScreen({ projectId }: { projectId: string }) {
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
            <RoutesContent
                key={environmentId ?? "resolving-environment"}
                projectId={projectId}
                environment={environment}
                environmentId={environmentId}
                overviewQuery={overviewQuery}
            />
        </WorkspaceShell>
    );
}

function RoutesContent({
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
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<RouteSort>("requests");

    const {
        data,
        isPending,
        isError,
        error,
        refetch,
        isFetching,
        isPlaceholderData,
    } = useGetRoutes(projectId, {
        page,
        environmentId,
        range,
        method: method || undefined,
        search: search || undefined,
        sort,
    });
    const {
        data: summary,
        isPending: summaryPending,
        isError: summaryIsError,
        error: summaryError,
        refetch: refetchSummary,
        isFetching: summaryFetching,
        isPlaceholderData: summaryIsPlaceholder,
    } = useGetSummary(projectId, {
        environmentId,
        range,
        method: method || undefined,
        search: search || undefined,
    });

    const project = overviewQuery.data?.project;

    const overviewPending = overviewQuery.isPending;
    const refreshing =
        isFetching || summaryFetching || overviewQuery.isFetching;
    const hasActiveFilters = Boolean(method || search);

    const refresh = () => {
        refetch();
        refetchSummary();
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

    const changeSort = (next: RouteSort) => {
        setSort(next);
        setPage(1);
    };

    const applySearch = () => {
        setSearch(searchInput.trim());
        setPage(1);
    };

    const clearFilters = () => {
        setMethod("");
        setSearchInput("");
        setSearch("");
        setPage(1);
    };

    return (
        <>
            <div className="shell flex-1 pb-16 pt-8 md:pt-10">
                <div className="frame">
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                        <div className="min-w-0">
                            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                <h1 className="text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
                                    Routes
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

                    {isError && !data ? (
                        <div className="mt-7 max-w-xl">
                            <AuthNotice
                                tone="error"
                                title="Couldn't load routes"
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
                    ) : (
                        <>
                            {summary ? (
                                <>
                                    <RoutesSummary
                                        summary={summary}
                                        dimmed={summaryIsPlaceholder}
                                    />
                                    {summaryIsError ? (
                                        <div
                                            role="status"
                                            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-2.5 text-[12.5px]"
                                        >
                                            <p className="min-w-0 text-foreground/75">
                                                {
                                                    "Couldn't refresh the route summary. "
                                                }
                                                {summaryError}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    refetchSummary()
                                                }
                                                disabled={summaryFetching}
                                                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                            >
                                                <RefreshCw
                                                    className={cn(
                                                        "size-3",
                                                        summaryFetching &&
                                                            "animate-spin",
                                                    )}
                                                    strokeWidth={2}
                                                    aria-hidden="true"
                                                />
                                                Try again
                                            </button>
                                        </div>
                                    ) : null}
                                </>
                            ) : summaryIsError && !summaryPending ? (
                                <div
                                    role="status"
                                    className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-3 text-[12.5px]"
                                >
                                    <p className="min-w-0 text-foreground/75">
                                        {
                                            "Couldn't load the route summary. "
                                        }
                                        {summaryError}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => refetchSummary()}
                                        disabled={summaryFetching}
                                        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                    >
                                        <RefreshCw
                                            className={cn(
                                                "size-3",
                                                summaryFetching &&
                                                    "animate-spin",
                                            )}
                                            strokeWidth={2}
                                            aria-hidden="true"
                                        />
                                        Try again
                                    </button>
                                </div>
                            ) : (
                                <RoutesSummarySkeleton />
                            )}

                            {isPending ? <RoutesSkeleton /> : null}

                            {data ? (
                                <>
                                    <RoutesFilters
                                        range={range}
                                        method={method}
                                        sort={sort}
                                        search={search}
                                        searchInput={searchInput}
                                        onMethodChange={changeMethod}
                                        onSortChange={changeSort}
                                        onSearchInputChange={setSearchInput}
                                        onApplySearch={applySearch}
                                        onClear={clearFilters}
                                    />

                                    {isError ? (
                                        <div
                                            role="status"
                                            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-2.5 text-[12.5px]"
                                        >
                                            <p className="min-w-0 text-foreground/75">
                                                {"Couldn't refresh routes. "}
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
                                                        refreshing &&
                                                            "animate-spin",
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
                                            <RoutesEmpty
                                                hasActiveFilters={
                                                    hasActiveFilters
                                                }
                                                range={range}
                                                onClearFilters={clearFilters}
                                                onWidenRange={
                                                    range !== "30d"
                                                        ? () =>
                                                              changeRange(
                                                                  "30d",
                                                              )
                                                        : undefined
                                                }
                                            />
                                        ) : (
                                            <>
                                                <div className="mt-4">
                                                    <RoutesTable
                                                        routes={data.data}
                                                    />
                                                </div>
                                                <RoutesPagination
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
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
