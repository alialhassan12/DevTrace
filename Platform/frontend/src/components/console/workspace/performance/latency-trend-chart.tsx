"use client";

import {
    CartesianGrid,
    Line,
    LineChart,
    XAxis,
    YAxis,
    type TooltipContentProps,
} from "recharts";
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    type ChartConfig,
} from "@/components/ui/chart";
import { OverviewCard } from "@/src/components/console/workspace/overview/overview-card";
import {
    formatCount,
    formatDecimal,
    formatMs,
    formatMsAmount,
    formatMsUnit,
} from "@/src/lib/format";
import type { OverviewRange } from "@/src/types/overview";
import type { LatencyTrendPoint } from "@/src/types/performance";
import { cn } from "@/lib/utils";
import {
    PerformanceChartSkeleton,
    PerformancePanelEmpty,
    PerformancePanelError,
} from "./performance-states";

const TREND_SERIES = [
    { key: "p50_ms", label: "P50", color: "var(--color-p50_ms)" },
    { key: "p95_ms", label: "P95", color: "var(--color-p95_ms)" },
    { key: "p99_ms", label: "P99", color: "var(--color-p99_ms)" },
] as const;

const trendConfig = {
    p50_ms: { label: "P50", color: "var(--chart-3)" },
    p95_ms: {
        label: "P95",
        theme: {
            light: "oklch(0.666 0.179 58.318)",
            dark: "oklch(0.769 0.188 70.08)",
        },
    },
    p99_ms: { label: "P99", color: "var(--destructive)" },
} satisfies ChartConfig;

const tickFormats: Record<OverviewRange, Intl.DateTimeFormat> = {
    "1h": new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }),
    "24h": new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }),
    "7d": new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        hour12: false,
    }),
    "30d": new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
    }),
};

const fullDateFormat = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
});

/** Parse the raw Postgres timestamp text the trend endpoint returns. */
function parseBucket(value: string) {
    const match = value.match(
        /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}(?::?\d{2})?)?$/,
    );

    if (!match) {
        const fallback = new Date(value);
        return Number.isNaN(fallback.getTime()) ? null : fallback;
    }

    const [, datePart, timePart, fraction, zone] = match;
    let iso = `${datePart}T${timePart}`;

    if (fraction) iso += `.${fraction.slice(0, 3).padEnd(3, "0")}`;

    if (zone === "Z") {
        iso += "Z";
    } else if (zone) {
        const digits = zone.slice(1).replace(":", "");
        iso += `${zone[0]}${digits.slice(0, 2)}:${digits.slice(2, 4) || "00"}`;
    } else {
        iso += "Z";
    }

    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatBucketTick(value: string, range: OverviewRange) {
    const date = parseBucket(value);
    return date ? tickFormats[range].format(date) : value;
}

function formatBucketFull(value: string) {
    const date = parseBucket(value);
    return date ? fullDateFormat.format(date) : value;
}

function TrendTooltip({ active, payload }: TooltipContentProps) {
    if (!active || !payload?.length) return null;

    const point = payload[0]?.payload as LatencyTrendPoint | undefined;
    if (!point) return null;

    const errorRate =
        point.requests > 0 ? (point.errors / point.requests) * 100 : 0;

    return (
        <div className="grid min-w-[196px] gap-2 rounded-xl bg-popover px-3 py-2.5 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/5 dark:ring-foreground/10">
            <div className="space-y-1">
                <p className="font-medium">
                    {formatBucketFull(point.bucket)}
                </p>
                <p className="nums text-[11px] text-muted-foreground">
                    {formatCount(point.requests)} requests ·{" "}
                    {formatCount(point.errors)}{" "}
                    {point.errors === 1 ? "error" : "errors"} (
                    {formatDecimal(errorRate, 1)}%)
                </p>
            </div>
            <div className="grid gap-1.5 border-t border-border pt-2">
                {TREND_SERIES.map((series) => (
                    <div
                        key={series.key}
                        className="flex items-center justify-between gap-4"
                    >
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span
                                aria-hidden="true"
                                className="size-2 shrink-0 rounded-[2px]"
                                style={{ backgroundColor: series.color }}
                            />
                            {series.label}
                        </span>
                        <span className="nums font-mono font-medium text-foreground">
                            {formatMs(point[series.key])}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function TrendChart({
    points,
    range,
}: {
    points: LatencyTrendPoint[];
    range: OverviewRange;
}) {
    return (
        <div className="px-2 pb-2 pt-3 sm:px-4 sm:pb-3">
            <ChartContainer
                config={trendConfig}
                className="aspect-auto h-[280px] w-full"
            >
                <LineChart
                    data={points}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    accessibilityLayer
                >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                        dataKey="bucket"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        minTickGap={32}
                        tickFormatter={(value) =>
                            formatBucketTick(String(value), range)
                        }
                    />
                    <YAxis
                        width={54}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={6}
                        tickFormatter={(value) => {
                            const amount = Number(value);
                            return `${formatMsAmount(amount)}${formatMsUnit(amount)}`;
                        }}
                    />
                    <ChartTooltip
                        content={(props) => <TrendTooltip {...props} />}
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    {TREND_SERIES.map((series) => (
                        <Line
                            key={series.key}
                            type="monotone"
                            dataKey={series.key}
                            name={series.key}
                            stroke={series.color}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{
                                r: 3.5,
                                strokeWidth: 0,
                                fill: series.color,
                            }}
                            connectNulls
                        />
                    ))}
                </LineChart>
            </ChartContainer>
        </div>
    );
}

export function LatencyTrendCard({
    points,
    range,
    isPending,
    isError,
    error,
    isFetching,
    isPlaceholderData,
    onRetry,
}: {
    points: LatencyTrendPoint[] | undefined;
    range: OverviewRange;
    isPending: boolean;
    isError: boolean;
    error: string | null;
    isFetching: boolean;
    isPlaceholderData: boolean;
    onRetry: () => void;
}) {
    const hasLatency = Boolean(
        points?.some(
            (point) =>
                point.p50_ms !== null ||
                point.p95_ms !== null ||
                point.p99_ms !== null,
        ),
    );

    return (
        <OverviewCard
            title="Latency trend"
            meta={`Last ${range}`}
            className="lg:col-span-12 xl:col-span-6"
        >
            {points ? (
                <div
                    className={cn(
                        "transition-opacity",
                        isPlaceholderData && "opacity-60",
                    )}
                >
                    {hasLatency ? (
                        <TrendChart points={points} range={range} />
                    ) : (
                        <PerformancePanelEmpty>
                            No latency samples in the last {range}.
                        </PerformancePanelEmpty>
                    )}
                </div>
            ) : isPending ? (
                <PerformanceChartSkeleton />
            ) : isError ? (
                <PerformancePanelError
                    title="Couldn't load the latency trend"
                    message={error}
                    onRetry={onRetry}
                    isRetrying={isFetching}
                />
            ) : null}
        </OverviewCard>
    );
}
