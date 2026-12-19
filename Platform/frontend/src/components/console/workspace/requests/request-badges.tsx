import type { RequestOutcome } from "@/src/types/request";
import { cn } from "@/lib/utils";

export function MethodBadge({
    method,
    className,
}: {
    method: string | null | undefined;
    className?: string;
}) {
    return (
        <span
            className={cn(
                "inline-flex h-6 min-w-14 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60 px-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.04em] text-foreground/80",
                className,
            )}
        >
            {method ?? "—"}
        </span>
    );
}

export function OutcomePill({
    outcome,
    className,
}: {
    outcome: RequestOutcome | string;
    className?: string;
}) {
    const isError = outcome === "error";
    const isAborted = outcome === "aborted";

    return (
        <span
            className={cn(
                "inline-flex h-6 shrink-0 items-center rounded-full border px-2.5 text-[11px] font-medium capitalize",
                isError
                    ? "border-destructive/25 bg-destructive/10 text-destructive"
                    : isAborted
                      ? "border-border bg-muted/70 text-muted-foreground"
                      : "border-primary/30 bg-primary/15 text-foreground",
                className,
            )}
        >
            {outcome}
        </span>
    );
}
