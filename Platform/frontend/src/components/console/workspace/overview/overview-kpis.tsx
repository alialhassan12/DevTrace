import {
    formatCount,
    formatDecimal,
    formatMs,
    formatMsAmount,
    formatMsUnit,
} from "@/src/lib/format";
import type { OverviewKpis as OverviewKpisData } from "@/src/types/overview";

export function OverviewKpis({ kpis }: { kpis: OverviewKpisData }) {
    const p95 = kpis.p95_ms;

    const tiles = [
        {
            value: formatCount(kpis.requests),
            unit: "",
            label: "Requests",
            note:
                kpis.aborted > 0
                    ? `${formatCount(kpis.aborted)} aborted`
                    : "in this range",
        },
        {
            value: formatDecimal(kpis.error_rate, 2),
            unit: "%",
            label: "Error rate",
            note: `${formatCount(kpis.errors)} of ${formatCount(kpis.requests)} failed`,
        },
        {
            value: p95 === null ? "—" : formatMsAmount(p95),
            unit: p95 === null ? "" : formatMsUnit(p95),
            label: "p95 latency",
            note: `p50 ${formatMs(kpis.p50_ms)} · p99 ${formatMs(kpis.p99_ms)}`,
        },
        {
            value: formatDecimal(kpis.throughput_per_min, 2),
            unit: "/min",
            label: "Throughput",
            note: "average over range",
        },
    ];

    return (
        <section
            aria-label="Key metrics"
            className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4"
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
                    <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                        {tile.note}
                    </p>
                </div>
            ))}
        </section>
    );
}
