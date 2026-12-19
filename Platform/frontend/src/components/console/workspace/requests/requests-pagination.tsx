import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatCount } from "@/src/lib/format";

export function RequestsPagination({
    page,
    lastPage,
    total,
    from,
    to,
    onPageChange,
    disabled = false,
}: {
    page: number;
    lastPage: number;
    total: number;
    from: number | null;
    to: number | null;
    onPageChange: (page: number) => void;
    disabled?: boolean;
}) {
    if (total === 0) return null;

    return (
        <nav
            aria-label="Request pagination"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-muted-foreground"
        >
            <p className="nums">
                Showing {from ?? 0}–{to ?? 0} of {formatCount(total)}{" "}
                {total === 1 ? "request" : "requests"}
            </p>

            {lastPage > 1 ? (
                <div className="flex items-center gap-2">
                    <span className="nums mr-1 hidden sm:inline">
                        Page {page} of {lastPage}
                    </span>
                    <button
                        type="button"
                        onClick={() => onPageChange(page - 1)}
                        disabled={disabled || page <= 1}
                        aria-label="Previous page"
                        className="inline-flex h-8 w-8 items-center justify-center gap-1 rounded-full border border-border bg-background text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40 sm:w-auto sm:px-3"
                    >
                        <ChevronLeft
                            className="size-3.5"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        <span className="hidden sm:inline">Previous</span>
                    </button>
                    <span
                        aria-hidden="true"
                        className="nums text-[12px] sm:hidden"
                    >
                        {page} / {lastPage}
                    </span>
                    <button
                        type="button"
                        onClick={() => onPageChange(page + 1)}
                        disabled={disabled || page >= lastPage}
                        aria-label="Next page"
                        className="inline-flex h-8 w-8 items-center justify-center gap-1 rounded-full border border-border bg-background text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40 sm:w-auto sm:px-3"
                    >
                        <span className="hidden sm:inline">Next</span>
                        <ChevronRight
                            className="size-3.5"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    </button>
                </div>
            ) : null}
        </nav>
    );
}
