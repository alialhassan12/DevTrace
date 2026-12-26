"use client";

import {
    Bar,
    BarChart,
    CartesianGrid,
    XAxis,
    YAxis,
    type TooltipContentProps,
} from "recharts";
import {
    ChartContainer,
    ChartTooltip,
    type ChartConfig,
} from "@/components/ui/chart";
import { OverviewCard } from "@/src/components/console/workspace/overview/overview-card";
import { formatCount, formatDecimal } from "@/src/lib/format";
import type { OverviewRange } from "@/src/types/overview";
import {
    DISTRIBUTION_BUCKET_LABELS,
    type DistributionBucket,
    type LatencyDistributionBucket,
} from "@/src/types/performance";
import { cn } from "@/lib/utils";
import {
    PerformanceChartSkeleton,
    PerformancePanelEmpty,
    PerformancePanelError,
} from "./performance-states";

const distributionConfig = {
    requests: { label: "Requests", color: "var(--chart-3)" },
} satisfies ChartConfig;

function DistributionTooltip({ active, payload }: TooltipContentProps) {
    if (!active || !payload?.length) return null;

    const bucket = payload[0]?.payload as
        | LatencyDistributionBucket
        | undefined;
    if (!bucket) return null;

    const label = DISTRIBUTION_BUCKET_LABELS[bucket.duration_range];

    return (
        <div className="grid min-w-[170px] gap-2 rounded-xl bg-popover px-3 py-2.5 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/5 dark:ring-foreground/10">
            <div className="flex items-center gap-1.5 font-medium">
                <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: "var(--color-requests)" }}
                />
                {label.full}
            </div>
            <div className="grid gap-1 border-t border-border pt-2">
                <div className="flex items-center justify-between gap-6">
                    <span className="text-muted-foreground">Requests</span>
                    <span className="nums font-mono font-medium text-foreground">
                        {formatCount(bucket.requests)}
                    </span>
                </div>
                <div className="flex items-center justify-between gap-6">
                    <span className="text-muted-foreground">Share</span>
                    <span className="nums font-mono font-medium text-foreground">
                        {formatDecimal(bucket.percentage, 2)}%
                    </span>
                </div>
            </div>
        </div>
    );
}

function DistributionChart({
    buckets,
}: {
    buckets: LatencyDistributionBucket[];
}) {
    return (
        <div className="px-2 pb-2 pt-3 sm:px-4 sm:pb-3">
            <ChartContainer
                config={distributionConfig}
                className="aspect-auto h-[280px] w-full"
            >
                <BarChart
                    data={buckets}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    accessibilityLayer
                >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                        dataKey="duration_range"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        interval={0}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(value) =>
                            DISTRIBUTION_BUCKET_LABELS[
                                value as DistributionBucket
                            ]?.short ?? String(value)
                        }
                    />
                    <YAxis
                        width={40}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={6}
                        allowDecimals={false}
                        tickFormatter={(value) => formatCount(Number(value))}
                    />
                    <ChartTooltip
                        content={(props) => (
                            <DistributionTooltip {...props} />
                        )}
                    />
                    <Bar
                        dataKey="requests"
                        name="requests"
                        fill="var(--color-requests)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={44}
                    />
                </BarChart>
            </ChartContainer>
        </div>
    );
}

export function LatencyDistributionCard({
    buckets,
    range,
    isPending,
    isError,
    error,
    isFetching,
    isPlaceholderData,
    onRetry,
}: {
    buckets: LatencyDistributionBucket[] | undefined;
    range: OverviewRange;
    isPending: boolean;
    isError: boolean;
    error: string | null;
    isFetching: boolean;
    isPlaceholderData: boolean;
    onRetry: () => void;
}) {
    const total = buckets?.reduce((sum, bucket) => sum + bucket.requests, 0);

    return (
        <OverviewCard
            title="Latency distribution"
            meta={
                buckets
                    ? `${formatCount(total ?? 0)} requests`
                    : undefined
            }
            className="lg:col-span-12 xl:col-span-6"
        >
            {buckets ? (
                <div
                    className={cn(
                        "transition-opacity",
                        isPlaceholderData && "opacity-60",
                    )}
                >
                    {(total ?? 0) > 0 ? (
                        <DistributionChart buckets={buckets} />
                    ) : (
                        <PerformancePanelEmpty>
                            No duration samples in the last {range}.
                        </PerformancePanelEmpty>
                    )}
                </div>
            ) : isPending ? (
                <PerformanceChartSkeleton />
            ) : isError ? (
                <PerformancePanelError
                    title="Couldn't load the latency distribution"
                    message={error}
                    onRetry={onRetry}
                    isRetrying={isFetching}
                />
            ) : null}
        </OverviewCard>
    );
}
