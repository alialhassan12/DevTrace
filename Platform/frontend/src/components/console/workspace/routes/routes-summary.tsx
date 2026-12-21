import {
    formatCount,
    formatDecimal,
    formatMsAmount,
    formatMsUnit,
} from "@/src/lib/format";
import type { RoutesSummary as RoutesSummaryData } from "@/src/types/route";
import { cn } from "@/lib/utils";

function routeLabel(method: string | null, route: string | null) {
    if (!method && !route) return "—";
    return [method, route].filter(Boolean).join(" ");
}

export function RoutesSummary({
    summary,
    dimmed = false,
}: {
    summary: RoutesSummaryData;
    dimmed?: boolean;
}) {
    const slowest = summary.slowest_route;
    const slowestP95 = slowest?.p95_ms ?? null;
    const errorLeader = summary.highest_error_rate;
    const errorRate = errorLeader?.error_rate ?? null;

    const tiles = [
        {
            value: formatCount(summary.routes),
            unit: "",
            label: "Routes",
            note: "matched in this range",
            mono: false,
        },
        {
            value: formatCount(summary.requests),
            unit: "",
            label: "Requests",
            note: "across matched routes",
            mono: false,
        },
        {
            value:
                slowest && slowestP95 !== null
                    ? formatMsAmount(slowestP95)
                    : "—",
            unit:
                slowest && slowestP95 !== null
                    ? formatMsUnit(slowestP95)
                    : "",
            label: "Slowest route p95",
            note: slowest
                ? routeLabel(slowest.method, slowest.route)
                : "No route data yet",
            mono: Boolean(slowest),
        },
        {
            value:
                errorLeader && errorRate !== null
                    ? formatDecimal(errorRate, 2)
                    : "—",
            unit: errorLeader && errorRate !== null ? "%" : "",
            label: "Highest error rate",
            note: errorLeader
                ? routeLabel(errorLeader.method, errorLeader.route)
                : "No route data yet",
            mono: Boolean(errorLeader),
        },
    ];

    return (
        <section
            aria-label="Route summary"
            className={cn(
                "mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border transition-opacity sm:grid-cols-4",
                dimmed && "opacity-70",
            )}
        >
            {tiles.map((tile) => (
                <div
                    key={tile.label}
                    className="min-w-0 bg-card px-5 py-4 sm:px-6 sm:py-5"
                >
                    <p className="nums text-[28px] font-medium leading-none tracking-tight sm:text-[32px]">
                        {tile.value}
                        {tile.unit ? (
                            <span className="ml-1 text-[14px] font-normal tracking-normal text-muted-foreground">
                                {tile.unit}
                            </span>
                        ) : null}
                    </p>
                    <p className="mt-2.5 text-[12.5px] font-medium text-foreground/80">
                        {tile.label}
                    </p>
                    <p
                        title={tile.note}
                        className={cn(
                            "mt-0.5 truncate text-[11.5px] leading-snug text-muted-foreground",
                            tile.mono && "font-mono text-[11px]",
                        )}
                    >
                        {tile.note}
                    </p>
                </div>
            ))}
        </section>
    );
}

export function RoutesSummarySkeleton() {
    return (
        <div
            aria-hidden="true"
            className="mt-7 grid animate-pulse grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4"
        >
            {[0, 1, 2, 3].map((tile) => (
                <div
                    key={tile}
                    className="min-w-0 bg-card px-5 py-4 sm:px-6 sm:py-5"
                >
                    <div className="h-7 w-20 max-w-full rounded-full bg-muted sm:h-8" />
                    <div className="mt-3 h-3 w-16 rounded-full bg-muted" />
                    <div className="mt-1.5 h-2.5 w-24 max-w-full rounded-full bg-muted" />
                </div>
            ))}
        </div>
    );
}
