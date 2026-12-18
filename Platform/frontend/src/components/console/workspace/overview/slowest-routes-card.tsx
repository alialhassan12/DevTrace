import { formatCount, formatDecimal, formatMs } from "@/src/lib/format";
import type { SlowestRoute } from "@/src/types/overview";
import { OverviewCard } from "./overview-card";

export function SlowestRoutesCard({ routes }: { routes: SlowestRoute[] }) {
    return (
        <OverviewCard
            title="Slowest routes"
            meta="By p95 · min 3 requests"
            className="lg:col-span-5"
        >
            {routes.length === 0 ? (
                <p className="px-5 py-8 text-center text-[12.5px] leading-relaxed text-muted-foreground">
                    No route has at least three requests in this range yet.
                </p>
            ) : (
                <ol className="divide-y divide-border">
                    {routes.map((route, index) => (
                        <li
                            key={`${route.route ?? "unknown"}-${index}`}
                            className="flex items-center gap-3 px-5 py-3"
                        >
                            <span
                                aria-hidden="true"
                                className="nums w-5 shrink-0 text-[11.5px] text-muted-foreground"
                            >
                                {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-mono text-[12.5px]">
                                    {route.route ?? "—"}
                                </p>
                                <p className="nums mt-0.5 text-[11.5px] text-muted-foreground">
                                    {formatCount(route.requests)} req ·{" "}
                                    {formatDecimal(route.error_rate, 1)}% err
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="nums text-[13px] font-medium">
                                    {formatMs(route.p95_ms)}
                                </p>
                                <p className="text-[10.5px] text-muted-foreground">
                                    p95
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            )}
        </OverviewCard>
    );
}
