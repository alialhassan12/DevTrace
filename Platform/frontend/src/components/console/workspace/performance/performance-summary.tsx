import {
    formatDecimal,
    formatMsAmount,
    formatMsUnit,
} from "@/src/lib/format";
import type { PerformanceSummary } from "@/src/types/performance";
import { cn } from "@/lib/utils";

type SummaryTile = {
    label: string;
    note: string;
    value: string;
    unit: string;
};

function latencyTile(label: string, value: number | null, note: string): SummaryTile {
    return {
        label,
        note,
        value: value === null ? "—" : formatMsAmount(value),
        unit: value === null ? "" : formatMsUnit(value),
    };
}

export function PerformanceSummaryCards({
    summary,
    dimmed = false,
}: {
    summary: PerformanceSummary;
    dimmed?: boolean;
}) {
    const tiles: SummaryTile[] = [
        latencyTile("p50 latency", summary.p50_ms, "median duration"),
        latencyTile("p95 latency", summary.p95_ms, "95% finish faster"),
        latencyTile("p99 latency", summary.p99_ms, "99% finish faster"),
        latencyTile("average latency", summary.avg_ms, "mean in range"),
        {
            value:
                summary.error_rate === null
                    ? "—"
                    : formatDecimal(summary.error_rate, 2),
            unit: summary.error_rate === null ? "" : "%",
            label: "error rate",
            note: "errors or 5xx",
        },
    ];

    return (
        <section
            aria-label="Performance summary"
            className={cn(
                "mt-7 grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 xl:grid-cols-5",
                dimmed && "opacity-60",
            )}
        >
            {tiles.map((tile) => (
                <div
                    key={tile.label}
                    className="min-w-0 rounded-2xl border border-border bg-card px-5 py-4 sm:py-5"
                >
                    <p className="nums text-[28px] font-medium leading-none tracking-tight sm:text-[30px]">
                        {tile.value}
                        {tile.unit ? (
                            <span className="ml-1 text-[13.5px] font-normal tracking-normal text-muted-foreground">
                                {tile.unit}
                            </span>
                        ) : null}
                    </p>
                    <p className="mt-2.5 text-[12.5px] font-medium text-foreground/80">
                        {tile.label}
                    </p>
                    <p
                        title={tile.note}
                        className="mt-0.5 truncate text-[11.5px] leading-snug text-muted-foreground"
                    >
                        {tile.note}
                    </p>
                </div>
            ))}
        </section>
    );
}

export function PerformanceSummarySkeleton() {
    return (
        <div
            aria-hidden="true"
            className="mt-7 grid animate-pulse grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
        >
            {[0, 1, 2, 3, 4].map((tile) => (
                <div
                    key={tile}
                    className="min-w-0 rounded-2xl border border-border bg-card px-5 py-4 sm:py-5"
                >
                    <div className="h-7 w-20 max-w-full rounded-full bg-muted sm:h-8" />
                    <div className="mt-3 h-3 w-24 max-w-full rounded-full bg-muted" />
                    <div className="mt-1.5 h-2.5 w-28 max-w-full rounded-full bg-muted" />
                </div>
            ))}
        </div>
    );
}
