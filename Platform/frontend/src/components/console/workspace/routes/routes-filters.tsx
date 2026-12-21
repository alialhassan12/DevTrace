"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { REQUEST_METHODS } from "@/src/types/request";
import { ROUTE_SORTS, type RouteSort } from "@/src/types/route";
import type { OverviewRange } from "@/src/types/overview";

const SORT_LABELS: Record<RouteSort, string> = {
    requests: "Most requests",
    errors: "Most errors",
    error_rate: "Highest error rate",
    p95_ms: "Slowest p95",
    last_seen: "Recently seen",
};

type RoutesFiltersProps = {
    range: OverviewRange;
    method: string;
    sort: RouteSort;
    search: string;
    searchInput: string;
    onMethodChange: (value: string) => void;
    onSortChange: (value: RouteSort) => void;
    onSearchInputChange: (value: string) => void;
    onApplySearch: () => void;
    onClear: () => void;
};

const selectClass =
    "h-10 w-full appearance-none truncate rounded-full border border-border bg-background pl-3.5 pr-8 text-[12.5px] text-foreground outline-none transition-colors hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

export function RoutesFilters({
    range,
    method,
    sort,
    search,
    searchInput,
    onMethodChange,
    onSortChange,
    onSearchInputChange,
    onApplySearch,
    onClear,
}: RoutesFiltersProps) {
    const activeCount = [method, search].filter(Boolean).length;
    const searchDirty = searchInput.trim() !== search;
    const canClear = activeCount > 0 || searchInput.length > 0;

    return (
        <section
            aria-label="Route filters"
            className="mt-6 rounded-2xl border border-border bg-card p-3 sm:p-4"
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    onApplySearch();
                }}
                className="grid grid-cols-2 gap-2.5 xl:grid-cols-[minmax(0,1fr)_8.75rem_11rem_5.5rem]"
            >
                <label className="relative col-span-2 block min-w-0 xl:col-span-1">
                    <span className="sr-only">Search routes or paths</span>
                    <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(event) =>
                            onSearchInputChange(event.target.value)
                        }
                        placeholder="Search by route or path…"
                        spellCheck={false}
                        autoComplete="off"
                        className="h-10 w-full min-w-0 rounded-full border border-border bg-background pl-9 pr-3 font-mono text-[12px] text-foreground outline-none transition-colors placeholder:font-sans placeholder:text-[12.5px] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                    />
                </label>

                <div className="relative min-w-0">
                    <label htmlFor="routes-method" className="sr-only">
                        HTTP method
                    </label>
                    <select
                        id="routes-method"
                        value={method}
                        onChange={(event) =>
                            onMethodChange(event.target.value)
                        }
                        className={selectClass}
                    >
                        <option value="">All methods</option>
                        {REQUEST_METHODS.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                </div>

                <div className="relative min-w-0">
                    <label htmlFor="routes-sort" className="sr-only">
                        Sort routes
                    </label>
                    <select
                        id="routes-sort"
                        value={sort}
                        onChange={(event) =>
                            onSortChange(event.target.value as RouteSort)
                        }
                        className={selectClass}
                    >
                        {ROUTE_SORTS.map((item) => (
                            <option key={item} value={item}>
                                {SORT_LABELS[item]}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                </div>

                <button
                    type="submit"
                    disabled={!searchDirty}
                    className="col-span-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 xl:col-span-1"
                >
                    Search
                </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-[11.5px] text-muted-foreground">
                <p>
                    {activeCount > 0
                        ? `${activeCount} active ${activeCount === 1 ? "filter" : "filters"} · last ${range}`
                        : `Showing all routes in the last ${range}`}
                </p>
                <button
                    type="button"
                    onClick={onClear}
                    disabled={!canClear}
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                >
                    <X className="size-3" strokeWidth={2} aria-hidden="true" />
                    Clear filters
                </button>
            </div>
        </section>
    );
}
