"use client";

import { ChevronDown, Search, X } from "lucide-react";
import {
    REQUEST_METHODS,
    REQUEST_OUTCOMES,
    REQUEST_STATUS_CLASSES,
    type RequestOutcome,
    type RequestStatusClass,
} from "@/src/types/request";
import type { OverviewRange } from "@/src/types/overview";

const STATUS_CLASS_LABELS: Record<RequestStatusClass, string> = {
    "2xx": "2xx success",
    "3xx": "3xx redirect",
    "4xx": "4xx client",
    "5xx": "5xx server",
};

const OUTCOME_LABELS: Record<RequestOutcome, string> = {
    completed: "Completed",
    aborted: "Aborted",
    error: "Error",
};

type RequestsFiltersProps = {
    range: OverviewRange;
    method: string;
    statusClass: RequestStatusClass | "";
    outcome: RequestOutcome | "";
    route: string;
    routeInput: string;
    onMethodChange: (value: string) => void;
    onStatusClassChange: (value: RequestStatusClass | "") => void;
    onOutcomeChange: (value: RequestOutcome | "") => void;
    onRouteInputChange: (value: string) => void;
    onApplyRoute: () => void;
    onClear: () => void;
};

const selectClass =
    "h-10 w-full appearance-none truncate rounded-full border border-border bg-background pl-3.5 pr-8 text-[12.5px] text-foreground outline-none transition-colors hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

export function RequestsFilters({
    range,
    method,
    statusClass,
    outcome,
    route,
    routeInput,
    onMethodChange,
    onStatusClassChange,
    onOutcomeChange,
    onRouteInputChange,
    onApplyRoute,
    onClear,
}: RequestsFiltersProps) {
    const activeCount = [method, statusClass, outcome, route].filter(
        Boolean,
    ).length;
    const routeDirty = routeInput.trim() !== route;
    const canClear = activeCount > 0 || routeInput.length > 0;

    return (
        <section
            aria-label="Request filters"
            className="mt-6 rounded-2xl border border-border bg-card p-3 sm:p-4"
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    onApplyRoute();
                }}
                className="grid grid-cols-2 gap-2.5 xl:grid-cols-[minmax(0,1fr)_8.75rem_8.75rem_8.75rem_5.5rem]"
            >
                <label className="relative col-span-2 block min-w-0 xl:col-span-1">
                    <span className="sr-only">Route or path</span>
                    <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        value={routeInput}
                        onChange={(event) =>
                            onRouteInputChange(event.target.value)
                        }
                        placeholder="Filter by route or path…"
                        spellCheck={false}
                        autoComplete="off"
                        className="h-10 w-full min-w-0 rounded-full border border-border bg-background pl-9 pr-3 font-mono text-[12px] text-foreground outline-none transition-colors placeholder:font-sans placeholder:text-[12.5px] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                    />
                </label>

                <div className="relative min-w-0">
                    <label htmlFor="requests-method" className="sr-only">
                        HTTP method
                    </label>
                    <select
                        id="requests-method"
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
                    <label htmlFor="requests-status" className="sr-only">
                        Status class
                    </label>
                    <select
                        id="requests-status"
                        value={statusClass}
                        onChange={(event) =>
                            onStatusClassChange(
                                event.target.value as RequestStatusClass | "",
                            )
                        }
                        className={selectClass}
                    >
                        <option value="">All statuses</option>
                        {REQUEST_STATUS_CLASSES.map((item) => (
                            <option key={item} value={item}>
                                {STATUS_CLASS_LABELS[item]}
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
                    <label htmlFor="requests-outcome" className="sr-only">
                        Outcome
                    </label>
                    <select
                        id="requests-outcome"
                        value={outcome}
                        onChange={(event) =>
                            onOutcomeChange(
                                event.target.value as RequestOutcome | "",
                            )
                        }
                        className={selectClass}
                    >
                        <option value="">All outcomes</option>
                        {REQUEST_OUTCOMES.map((item) => (
                            <option key={item} value={item}>
                                {OUTCOME_LABELS[item]}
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
                    disabled={!routeDirty}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Apply
                </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-[11.5px] text-muted-foreground">
                <p>
                    {activeCount > 0
                        ? `${activeCount} active ${activeCount === 1 ? "filter" : "filters"} · last ${range}`
                        : `Showing all requests in the last ${range}`}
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
