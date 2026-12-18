import { formatDateTime, formatMs, statusDotClass } from "@/src/lib/format";
import type { RecentRequest } from "@/src/types/overview";
import { cn } from "@/lib/utils";
import { OverviewCard } from "./overview-card";

export function RecentRequestsCard({
    requests,
}: {
    requests: RecentRequest[];
}) {
    return (
        <OverviewCard
            title="Recent requests"
            meta="Latest 10 · all time"
            className="lg:col-span-12"
        >
            {requests.length === 0 ? (
                <p className="px-5 py-8 text-center text-[12.5px] text-muted-foreground">
                    No requests recorded yet.
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full table-fixed text-left">
                        <thead>
                            <tr className="border-b border-border text-[11.5px] text-muted-foreground">
                                <th className="hidden w-[9.5rem] px-5 py-2.5 font-normal sm:table-cell">
                                    Time
                                </th>
                                <th className="w-[4.25rem] px-2 py-2.5 font-normal sm:w-[4.75rem] sm:px-3">
                                    Method
                                </th>
                                <th className="px-2 py-2.5 font-normal sm:px-3">
                                    Route
                                </th>
                                <th className="w-[3.75rem] px-2 py-2.5 font-normal sm:w-[7.5rem] sm:px-3">
                                    Status
                                </th>
                                <th className="w-[5.25rem] px-3 py-2.5 text-right font-normal sm:w-[6.5rem] sm:px-5">
                                    Duration
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {requests.map((request) => {
                                const label = request.route ?? request.path;
                                const distinctPath = Boolean(
                                    request.route &&
                                        request.path &&
                                        request.route !== request.path,
                                );

                                return (
                                    <tr
                                        key={request.event_id}
                                        className="text-[12.5px] transition-colors hover:bg-muted/40"
                                    >
                                        <td className="nums hidden whitespace-nowrap px-5 py-3 text-[11.5px] text-muted-foreground sm:table-cell">
                                            {formatDateTime(request.received_at)}
                                        </td>
                                        <td className="whitespace-nowrap px-2 py-3 font-mono text-[11.5px] text-muted-foreground sm:px-3">
                                            {request.method ?? "—"}
                                        </td>
                                        <td className="px-2 py-3 sm:px-3">
                                            <p className="truncate font-mono text-[12.5px]">
                                                {label}
                                            </p>
                                            {distinctPath ? (
                                                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                                                    {request.path}
                                                </p>
                                            ) : null}
                                        </td>
                                        <td className="whitespace-nowrap px-2 py-3 sm:px-3">
                                            <span className="nums inline-flex items-center gap-1.5">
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
                                                <span className="ml-1.5 hidden text-[11px] text-muted-foreground sm:inline">
                                                    {request.outcome}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="nums whitespace-nowrap px-3 py-3 text-right text-muted-foreground sm:px-5">
                                            {formatMs(request.duration_ms)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </OverviewCard>
    );
}
