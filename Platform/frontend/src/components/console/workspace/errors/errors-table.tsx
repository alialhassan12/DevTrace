import { ChevronRight } from "lucide-react";
import { formatDateTime, formatMs, statusDotClass } from "@/src/lib/format";
import type { ErrorListItem } from "@/src/types/error";
import { cn } from "@/lib/utils";
import { MethodBadge } from "../requests/request-badges";

function routeLabel(error: ErrorListItem) {
    return error.route ?? error.path ?? "—";
}

function hasDistinctPath(error: ErrorListItem) {
    return Boolean(error.route && error.path && error.route !== error.path);
}

function errorTitle(error: ErrorListItem) {
    if (error.error_name) return error.error_name;
    if (error.status_code !== null) return `HTTP ${error.status_code}`;
    return "Unhandled error";
}

function errorMessage(error: ErrorListItem) {
    if (error.error_message) return error.error_message;
    if (error.status_code !== null && error.status_code >= 500) {
        return "No exception payload captured";
    }
    return "No error message captured";
}

export function ErrorsTable({
    errors,
    onSelect,
}: {
    errors: ErrorListItem[];
    onSelect: (error: ErrorListItem) => void;
}) {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[60rem] table-fixed text-left">
                    <thead>
                        <tr className="border-b border-border bg-muted/30 text-[11.5px] text-muted-foreground">
                            <th className="px-5 py-2.5 font-normal">Error</th>
                            <th className="w-[12rem] px-3 py-2.5 font-normal">
                                Route
                            </th>
                            <th className="w-[5.5rem] px-3 py-2.5 font-normal">
                                Method
                            </th>
                            <th className="w-[5rem] px-3 py-2.5 font-normal">
                                Status
                            </th>
                            <th className="w-[9.25rem] px-3 py-2.5 font-normal">
                                Received
                            </th>
                            <th className="w-[5.5rem] px-3 py-2.5 text-right font-normal">
                                Duration
                            </th>
                            <th className="w-10 px-3 py-2.5">
                                <span className="sr-only">Details</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {errors.map((error) => {
                            const title = errorTitle(error);
                            const message = errorMessage(error);
                            const label = routeLabel(error);
                            const showPath = hasDistinctPath(error);

                            return (
                                <tr
                                    key={error.event_id}
                                    onClick={() => onSelect(error)}
                                    className="group cursor-pointer text-[12.5px] transition-colors hover:bg-muted/40"
                                >
                                    <td className="px-5 py-3">
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                onSelect(error);
                                            }}
                                            className="block w-full min-w-0 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                        >
                                            <span
                                                title={title}
                                                className={cn(
                                                    "block truncate font-medium",
                                                    error.error_name
                                                        ? "text-foreground"
                                                        : "text-muted-foreground",
                                                )}
                                            >
                                                {title}
                                            </span>
                                            <span
                                                title={message}
                                                className="mt-0.5 block truncate text-[11.5px] text-muted-foreground"
                                            >
                                                {message}
                                            </span>
                                        </button>
                                    </td>
                                    <td className="px-3 py-3">
                                        <span
                                            title={label}
                                            className="block truncate font-mono text-[12px]"
                                        >
                                            {label}
                                        </span>
                                        {showPath ? (
                                            <p
                                                title={error.path ?? undefined}
                                                className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground"
                                            >
                                                {error.path}
                                            </p>
                                        ) : null}
                                    </td>
                                    <td className="px-3 py-3">
                                        <MethodBadge method={error.method} />
                                    </td>
                                    <td className="px-3 py-3">
                                        <span className="nums inline-flex items-center gap-1.5 font-medium">
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    "size-1.5 shrink-0 rounded-full",
                                                    statusDotClass(
                                                        error.status_code,
                                                        error.outcome,
                                                    ),
                                                )}
                                            />
                                            {error.status_code ?? "—"}
                                        </span>
                                    </td>
                                    <td className="nums whitespace-nowrap px-3 py-3 text-[11.5px] text-muted-foreground">
                                        {formatDateTime(error.received_at)}
                                    </td>
                                    <td className="nums whitespace-nowrap px-3 py-3 text-right text-muted-foreground">
                                        {formatMs(error.duration_ms)}
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        <ChevronRight
                                            className="ml-auto size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                        />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
                {errors.map((error) => {
                    const title = errorTitle(error);
                    const message = errorMessage(error);
                    const label = routeLabel(error);
                    const showPath = hasDistinctPath(error);

                    return (
                        <li key={error.event_id}>
                            <button
                                type="button"
                                onClick={() => onSelect(error)}
                                className="block w-full px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                            >
                                <div className="flex items-center gap-2">
                                    <MethodBadge method={error.method} />
                                    <span className="nums inline-flex items-center gap-1.5 text-[12px] font-medium">
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "size-1.5 shrink-0 rounded-full",
                                                statusDotClass(
                                                    error.status_code,
                                                    error.outcome,
                                                ),
                                            )}
                                        />
                                        {error.status_code ?? "—"}
                                    </span>
                                    <span className="nums ml-auto text-[12px] text-muted-foreground">
                                        {formatMs(error.duration_ms)}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-start gap-2">
                                    <div className="min-w-0 flex-1">
                                        <p
                                            title={title}
                                            className={cn(
                                                "truncate text-[13px] font-medium",
                                                error.error_name
                                                    ? "text-foreground"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {title}
                                        </p>
                                        <p className="mt-0.5 line-clamp-2 break-words text-[12px] leading-relaxed text-foreground/70">
                                            {message}
                                        </p>
                                        <p
                                            title={label}
                                            className="mt-1.5 truncate font-mono text-[11.5px] text-foreground/75"
                                        >
                                            {label}
                                        </p>
                                        {showPath ? (
                                            <p
                                                title={error.path ?? undefined}
                                                className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground"
                                            >
                                                {error.path}
                                            </p>
                                        ) : null}
                                        <p className="nums mt-1.5 text-[11px] text-muted-foreground">
                                            {formatDateTime(error.received_at)}
                                        </p>
                                    </div>
                                    <ChevronRight
                                        className="mt-0.5 size-4 shrink-0 text-muted-foreground/60"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                    />
                                </div>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
