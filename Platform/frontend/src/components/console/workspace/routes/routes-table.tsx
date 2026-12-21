import type { ReactNode } from "react";
import {
    formatCount,
    formatDateTime,
    formatDecimal,
    formatMs,
} from "@/src/lib/format";
import type { RouteListItem } from "@/src/types/route";
import { cn } from "@/lib/utils";
import { MethodBadge } from "../requests/request-badges";

function routeLabel(route: RouteListItem) {
    return route.route ?? "—";
}

function routeKey(route: RouteListItem, index: number) {
    return `${route.method ?? "unknown"}-${route.route ?? "unknown"}-${index}`;
}

function LatencyCell({ route }: { route: RouteListItem }) {
    return (
        <div className="flex flex-col items-end gap-0.5">
            <span className="nums font-medium">{formatMs(route.p95_ms)}</span>
            <span className="nums whitespace-nowrap text-[10.5px] text-muted-foreground">
                p50 {formatMs(route.p50_ms)} · p99 {formatMs(route.p99_ms)}
            </span>
        </div>
    );
}

function ErrorsCell({ route }: { route: RouteListItem }) {
    return (
        <div className="flex flex-col items-end gap-0.5">
            <span
                className={cn(
                    "nums font-medium",
                    route.errors > 0 ? "text-destructive" : "text-foreground",
                )}
            >
                {formatCount(route.errors)}
            </span>
            {route.aborted > 0 ? (
                <span className="nums whitespace-nowrap text-[10.5px] text-muted-foreground">
                    {formatCount(route.aborted)} aborted
                </span>
            ) : null}
        </div>
    );
}

function MobileStat({
    label,
    children,
    className,
}: {
    label: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className="min-w-0">
            <p className="text-[10.5px] text-muted-foreground">{label}</p>
            <p className={cn("nums mt-0.5 text-[12px] font-medium", className)}>
                {children}
            </p>
        </div>
    );
}

export function RoutesTable({ routes }: { routes: RouteListItem[] }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[46rem] table-fixed text-left">
                    <thead>
                        <tr className="border-b border-border bg-muted/30 text-[11.5px] text-muted-foreground">
                            <th className="w-[5.5rem] px-5 py-2.5 font-normal">
                                Method
                            </th>
                            <th className="px-3 py-2.5 font-normal">Route</th>
                            <th className="w-[5.5rem] px-3 py-2.5 text-right font-normal">
                                Requests
                            </th>
                            <th className="w-[6.5rem] px-3 py-2.5 text-right font-normal">
                                Errors
                            </th>
                            <th className="w-[6rem] px-3 py-2.5 text-right font-normal">
                                Error rate
                            </th>
                            <th className="w-[9.5rem] px-3 py-2.5 text-right font-normal">
                                p95
                            </th>
                            <th className="w-[8.5rem] px-5 py-2.5 text-right font-normal">
                                Last seen
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {routes.map((route, index) => (
                            <tr
                                key={routeKey(route, index)}
                                className="text-[12.5px]"
                            >
                                <td className="px-5 py-3">
                                    <MethodBadge method={route.method} />
                                </td>
                                <td className="px-3 py-3">
                                    <span
                                        title={route.route ?? undefined}
                                        className="block truncate font-mono text-[12.5px]"
                                    >
                                        {routeLabel(route)}
                                    </span>
                                </td>
                                <td className="nums px-3 py-3 text-right font-medium">
                                    {formatCount(route.requests)}
                                </td>
                                <td className="px-3 py-3 text-right">
                                    <ErrorsCell route={route} />
                                </td>
                                <td className="px-3 py-3 text-right">
                                    <span
                                        className={cn(
                                            "nums font-medium",
                                            route.errors > 0
                                                ? "text-destructive"
                                                : "text-muted-foreground",
                                        )}
                                    >
                                        {formatDecimal(route.error_rate, 2)}%
                                    </span>
                                </td>
                                <td className="px-3 py-3 text-right">
                                    <LatencyCell route={route} />
                                </td>
                                <td className="nums whitespace-nowrap px-5 py-3 text-right text-[11.5px] text-muted-foreground">
                                    {formatDateTime(route.last_seen_at)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
                {routes.map((route, index) => (
                    <li
                        key={routeKey(route, index)}
                        className="px-4 py-3.5"
                    >
                        <div className="flex min-w-0 items-center gap-2">
                            <MethodBadge method={route.method} />
                            <span
                                title={route.route ?? undefined}
                                className="min-w-0 truncate font-mono text-[12.5px]"
                            >
                                {routeLabel(route)}
                            </span>
                        </div>

                        <div className="mt-3 grid grid-cols-4 gap-2">
                            <MobileStat label="Requests">
                                {formatCount(route.requests)}
                            </MobileStat>
                            <MobileStat
                                label="Errors"
                                className={cn(
                                    route.errors > 0 && "text-destructive",
                                )}
                            >
                                {formatCount(route.errors)}
                            </MobileStat>
                            <MobileStat
                                label="Error rate"
                                className={cn(
                                    route.errors > 0
                                        ? "text-destructive"
                                        : "text-muted-foreground",
                                )}
                            >
                                {formatDecimal(route.error_rate, 2)}%
                            </MobileStat>
                            <MobileStat label="p95">
                                {formatMs(route.p95_ms)}
                            </MobileStat>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            <span className="nums">
                                p50 {formatMs(route.p50_ms)} · p99{" "}
                                {formatMs(route.p99_ms)}
                                {route.aborted > 0
                                    ? ` · ${formatCount(route.aborted)} aborted`
                                    : ""}
                            </span>
                            <span className="nums">
                                {formatDateTime(route.last_seen_at)}
                            </span>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
