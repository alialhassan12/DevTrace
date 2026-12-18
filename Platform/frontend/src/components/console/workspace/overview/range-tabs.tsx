import { OVERVIEW_RANGES, type OverviewRange } from "@/src/types/overview";
import { cn } from "@/lib/utils";

export function RangeTabs({
    value,
    onChange,
    disabled = false,
}: {
    value: OverviewRange;
    onChange: (range: OverviewRange) => void;
    disabled?: boolean;
}) {
    return (
        <div
            role="group"
            aria-label="Time range"
            className="inline-flex items-center gap-0.5 rounded-full border border-border bg-muted/50 p-1"
        >
            {OVERVIEW_RANGES.map((range) => {
                const active = range === value;
                return (
                    <button
                        key={range}
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange(range)}
                        aria-pressed={active}
                        className={cn(
                            "nums h-8 min-w-11 rounded-full px-3 text-[12.5px] font-medium transition-colors disabled:opacity-50",
                            active
                                ? "bg-foreground text-background"
                                : "text-muted-foreground hover:bg-background hover:text-foreground",
                        )}
                    >
                        {range}
                    </button>
                );
            })}
        </div>
    );
}
