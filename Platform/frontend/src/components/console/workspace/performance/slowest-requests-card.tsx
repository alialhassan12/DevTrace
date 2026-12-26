import { ChevronRight } from "lucide-react";
import { OverviewCard } from "@/src/components/console/workspace/overview/overview-card";
import { formatDateTime, formatMs, statusDotClass } from "@/src/lib/format";
import type { OverviewRange } from "@/src/types/overview";
import type { SlowestRequest } from "@/src/types/performance";
import { cn } from "@/lib/utils";
import { MethodBadge, OutcomePill } from "../requests/request-badges";
import {
    PerformancePanelEmpty,
    PerformancePanelError,
} from "./performance-states";

function requestLabel(request: SlowestRequest) {
    return request.route ?? request.path ?? "—";
}

function hasDistinctPath(request: SlowestRequest) {
    return Boolean(
        request.route && request.path && request.route !== request.path,
    );
}

function StatusCell({ request }: { request: SlowestRequest }) {
    return (
        <div className="flex flex-col items-start gap-0.5">
            <span className="nums inline-flex items-center gap-1.5 font-medium">
                <span
                    aria-hidden="true"
                    className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        statusDotClass(request.status_code, request.outcome),
                    )}
                />
                {request.status_code ?? "—"}
            </span>
            {request.outcome !== "completed" ? (
                <span
                    className={cn(
                        "pl-3 text-[10.5px] capitalize",
                        request.outcome === "error"
                            ? "text-destructive"
                            : "text-muted-foreground",
                    )}
                >
                    {request.outcome}
                </span>
            ) : null}
        </div>
    );
}

function SlowestRequestsTableSkeleton() {
    return (
        <div aria-hidden="true" className="animate-pulse">
            <div className="hidden border-b border-border bg-muted/30 px-5 py-3 md:flex md:items-center md:gap-4">
                <div className="h-3 w-24 rounded-full bg-muted" />
                <div className="h-3 w-14 rounded-full bg-muted" />
                <div className="h-3 flex-1 rounded-full bg-muted" />
                <div className="h-3 w-14 rounded-full bg-muted" />
                <div className="h-3 w-16 rounded-full bg-muted" />
            </div>
            <div className="divide-y divide-border">
                {[0, 1, 2, 3, 4, 5].map((row) => (
                    <div
                        key={row}
                        className="flex items-center gap-4 px-4 py-4 sm:px-5"
                    >
                        <div className="hidden h-3 w-24 shrink-0 rounded-full bg-muted sm:block" />
                        <div className="h-6 w-14 shrink-0 rounded-md bg-muted" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="h-3.5 w-2/3 rounded-full bg-muted" />
                            <div className="h-2.5 w-24 rounded-full bg-muted md:hidden" />
                        </div>
                        <div className="h-3 w-10 shrink-0 rounded-full bg-muted" />
                        <div className="h-3 w-16 shrink-0 rounded-full bg-muted" />
                    </div>
                ))}
            </div>
        </div>
    );
}

function SlowestRequestsTable({
    requests,
    onSelect,
}: {
    requests: SlowestRequest[];
    onSelect: (request: SlowestRequest) => void;
}) {
    return (
        <>
            <div className="relative hidden overflow-x-auto md:block">
                <table className="w-full min-w-[44rem] table-fixed text-left">
                    <thead>
                        <tr className="border-b border-border bg-muted/30 text-[11.5px] text-muted-foreground">
                            <th className="w-[9.5rem] px-5 py-2.5 font-normal">
                                Received
                            </th>
                            <th className="w-[5.5rem] px-3 py-2.5 font-normal">
                                Method
                            </th>
                            <th className="px-3 py-2.5 font-normal">Route</th>
                            <th className="w-[6.5rem] px-3 py-2.5 font-normal">
                                Status
                            </th>
                            <th className="w-[6.5rem] px-3 py-2.5 text-right font-normal">
                                Duration
                            </th>
                            <th className="w-10 px-3 py-2.5">
                                <span className="sr-only">Details</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {requests.map((request) => {
                            const label = requestLabel(request);
                            const showPath = hasDistinctPath(request);

                            return (
                                <tr
                                    key={request.id}
                                    onClick={() => onSelect(request)}
                                    className="group cursor-pointer text-[12.5px] transition-colors hover:bg-muted/40"
                                >
                                    <td className="nums whitespace-nowrap px-5 py-3 text-[11.5px] text-muted-foreground">
                                        {formatDateTime(request.received_at)}
                                    </td>
                                    <td className="px-3 py-3">
                                        <MethodBadge method={request.method} />
                                    </td>
                                    <td className="px-3 py-3">
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                onSelect(request);
                                            }}
                                            className="block w-full min-w-0 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                        >
                                            <span className="block truncate font-mono text-[12.5px]">
                                                {label}
                                            </span>
                                        </button>
                                        {showPath ? (
                                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                                                {request.path}
                                            </p>
                                        ) : null}
                                    </td>
                                    <td className="px-3 py-3">
                                        <StatusCell request={request} />
                                    </td>
                                    <td className="nums whitespace-nowrap px-3 py-3 text-right font-medium text-foreground">
                                        {formatMs(request.duration_ms)}
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        <ChevronRight
                                            className="ml-auto size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                        />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
                {requests.map((request) => {
                    const label = requestLabel(request);
                    const showPath = hasDistinctPath(request);

                    return (
                        <li key={request.id}>
                            <button
                                type="button"
                                onClick={() => onSelect(request)}
                                className="block w-full px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                            >
                                <div className="flex flex-wrap items-center gap-2">
                                    <MethodBadge method={request.method} />
                                    <span className="nums inline-flex items-center gap-1.5 text-[12px] font-medium">
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "size-1.5 shrink-0 rounded-full",
                                                statusDotClass(
                                                    request.status_code,
                                                    request.outcome,
                                                ),
                                            )}
                                        />
                                        {request.status_code ?? "—"}
                                    </span>
                                    {request.outcome !== "completed" ? (
                                        <OutcomePill
                                            outcome={request.outcome}
                                            className="h-5 px-2 text-[10.5px]"
                                        />
                                    ) : null}
                                    <span className="nums ml-auto text-[12.5px] font-medium">
                                        {formatMs(request.duration_ms)}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-start gap-2">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-mono text-[12.5px]">
                                            {label}
                                        </p>
                                        {showPath ? (
                                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                                                {request.path}
                                            </p>
                                        ) : null}
                                        <p className="nums mt-1.5 text-[11px] text-muted-foreground">
                                            {formatDateTime(
                                                request.received_at,
                                            )}
                                        </p>
                                    </div>
                                    <ChevronRight
                                        className="mt-0.5 size-4 shrink-0 text-muted-foreground/60"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                    />
                                </div>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

export function SlowestRequestsCard({
    requests,
    range,
    isPending,
    isError,
    error,
    isFetching,
    isPlaceholderData,
    onRetry,
    onSelect,
}: {
    requests: SlowestRequest[] | undefined;
    range: OverviewRange;
    isPending: boolean;
    isError: boolean;
    error: string | null;
    isFetching: boolean;
    isPlaceholderData: boolean;
    onRetry: () => void;
    onSelect: (request: SlowestRequest) => void;
}) {
    return (
        <OverviewCard
            title="Slowest requests"
            meta="Top 20 by duration"
            className="mt-5"
        >
            {requests ? (
                requests.length === 0 ? (
                    <PerformancePanelEmpty className="min-h-[160px]">
                        No requests with a duration in the last {range}.
                    </PerformancePanelEmpty>
                ) : (
                    <div
                        className={cn(
                            "transition-opacity",
                            isPlaceholderData && "opacity-60",
                        )}
                    >
                        <SlowestRequestsTable
                            requests={requests}
                            onSelect={onSelect}
                        />
                    </div>
                )
            ) : isPending ? (
                <SlowestRequestsTableSkeleton />
            ) : isError ? (
                <PerformancePanelError
                    title="Couldn't load the slowest requests"
                    message={error}
                    onRetry={onRetry}
                    isRetrying={isFetching}
                    className="min-h-[180px]"
                />
            ) : null}
        </OverviewCard>
    );
}
