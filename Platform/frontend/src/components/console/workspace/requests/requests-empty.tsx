import { Inbox, SearchX } from "lucide-react";
import type { OverviewRange } from "@/src/types/overview";

export function RequestsEmpty({
    hasActiveFilters,
    range,
    onClearFilters,
    onWidenRange,
}: {
    hasActiveFilters: boolean;
    range: OverviewRange;
    onClearFilters: () => void;
    onWidenRange?: () => void;
}) {
    if (hasActiveFilters) {
        return (
            <div className="mt-4 rounded-2xl border border-dashed border-border px-6 py-14 text-center sm:py-16">
                <span
                    aria-hidden="true"
                    className="mx-auto grid size-11 place-items-center rounded-full bg-primary/20"
                >
                    <SearchX className="size-5" strokeWidth={1.75} />
                </span>
                <h2 className="mt-4 text-[18px] font-medium tracking-tight">
                    No requests match these filters
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-foreground/70">
                    Try a different method, status class, outcome, or route —
                    or clear the filters to see every request in the last{" "}
                    {range}.
                </p>
                <button
                    type="button"
                    onClick={onClearFilters}
                    className="mt-5 inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] font-medium transition-colors hover:bg-muted"
                >
                    Clear filters
                </button>
            </div>
        );
    }

    return (
        <div className="mt-4 rounded-2xl border border-dashed border-border px-6 py-14 text-center sm:py-16">
            <span
                aria-hidden="true"
                className="mx-auto grid size-11 place-items-center rounded-full bg-primary/20"
            >
                <Inbox className="size-5" strokeWidth={1.75} />
            </span>
            <h2 className="mt-4 text-[18px] font-medium tracking-tight">
                No requests in the last {range}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-foreground/70">
                Requests from your services will land here as soon as they are
                ingested. Try a wider time range or press Refresh to check
                again.
            </p>
            {onWidenRange ? (
                <button
                    type="button"
                    onClick={onWidenRange}
                    className="mt-5 inline-flex h-9 items-center rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
                >
                    Widen to 30d
                </button>
            ) : null}
        </div>
    );
}
