import { ChevronRight } from "lucide-react";
import { formatDateTime, formatMs, statusDotClass } from "@/src/lib/format";
import type { RequestListItem } from "@/src/types/request";
import { cn } from "@/lib/utils";
import { MethodBadge, OutcomePill } from "./request-badges";

function requestLabel(request: RequestListItem) {
    return request.route ?? request.path ?? "—";
}

function hasDistinctPath(request: RequestListItem) {
    return Boolean(
        request.route && request.path && request.route !== request.path,
    );
}

function StatusCell({ request }: { request: RequestListItem }) {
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

export function RequestsTable({
    requests,
    onSelect,
}: {
    requests: RequestListItem[];
    onSelect: (request: RequestListItem) => void;
}) {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="hidden overflow-x-auto md:block">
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
                            <th className="w-[6rem] px-3 py-2.5 text-right font-normal">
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
                                    key={request.event_id}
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
                                    <td className="nums whitespace-nowrap px-3 py-3 text-right text-muted-foreground">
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
                        <li key={request.event_id}>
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
                                    <span className="nums ml-auto text-[12px] text-muted-foreground">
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
                                            {request.environment
                                                ? ` · ${request.environment}`
                                                : ""}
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
        </div>
    );
}
