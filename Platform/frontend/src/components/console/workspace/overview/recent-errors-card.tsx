import { formatDateTime, formatMs, statusDotClass } from "@/src/lib/format";
import type { RecentError } from "@/src/types/overview";
import { cn } from "@/lib/utils";
import { OverviewCard } from "./overview-card";

export function RecentErrorsCard({ errors }: { errors: RecentError[] }) {
    return (
        <OverviewCard
            title="Recent errors"
            meta="Latest across the project"
            className="lg:col-span-7"
        >
            {errors.length === 0 ? (
                <div className="px-5 py-8 text-center">
                    <p className="text-[13px] font-medium">No errors recorded</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                        Unhandled exceptions and 5xx responses will collect
                        here.
                    </p>
                </div>
            ) : (
                <ul className="divide-y divide-border">
                    {errors.map((error) => {
                        const detail = [error.error_name, error.error_message]
                            .filter(Boolean)
                            .join(": ");

                        return (
                            <li
                                key={error.event_id}
                                className="flex items-start gap-3 px-5 py-3.5"
                            >
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "mt-[7px] size-1.5 shrink-0 rounded-full",
                                        statusDotClass(
                                            error.status_code,
                                            error.outcome,
                                        ),
                                    )}
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <span className="nums text-[12.5px] font-medium">
                                            {error.status_code ?? "ERR"}
                                        </span>
                                        <span className="font-mono text-[11.5px] text-muted-foreground">
                                            {error.method}
                                        </span>
                                        <span className="min-w-0 max-w-full truncate font-mono text-[12.5px]">
                                            {error.route}
                                        </span>
                                    </div>
                                    <p className="mt-1 truncate text-[12px] text-foreground/70">
                                        {detail ||
                                            `HTTP ${error.status_code ?? "error"} response with no exception payload`}
                                    </p>
                                    <p className="nums mt-1 text-[11px] text-muted-foreground sm:hidden">
                                        {formatDateTime(error.received_at)} ·{" "}
                                        {formatMs(error.duration_ms)}
                                    </p>
                                </div>
                                <div className="hidden shrink-0 text-right sm:block">
                                    <p className="nums whitespace-nowrap text-[11.5px] text-muted-foreground">
                                        {formatDateTime(error.received_at)}
                                    </p>
                                    <p className="nums mt-0.5 text-[11px] text-muted-foreground">
                                        {formatMs(error.duration_ms)}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </OverviewCard>
    );
}
