import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export function PerformanceRetryButton({
    onClick,
    isRetrying = false,
    className,
}: {
    onClick: () => void;
    isRetrying?: boolean;
    className?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={isRetrying}
            className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-[12px] font-medium transition-colors hover:bg-muted disabled:opacity-50",
                className,
            )}
        >
            <RefreshCw
                className={cn("size-3.5", isRetrying && "animate-spin")}
                strokeWidth={2}
                aria-hidden="true"
            />
            {isRetrying ? "Retrying…" : "Try again"}
        </button>
    );
}

export function PerformancePanelError({
    title,
    message,
    onRetry,
    isRetrying = false,
    className,
}: {
    title: string;
    message?: string | null;
    onRetry: () => void;
    isRetrying?: boolean;
    className?: string;
}) {
    return (
        <div
            role="status"
            className={cn(
                "flex min-h-[260px] flex-col items-center justify-center gap-1.5 px-5 py-10 text-center",
                className,
            )}
        >
            <p className="text-[13px] font-medium text-foreground/80">{title}</p>
            <p className="max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
                {message ?? "Something went wrong."}
            </p>
            <PerformanceRetryButton
                onClick={onRetry}
                isRetrying={isRetrying}
                className="mt-2.5"
            />
        </div>
    );
}

export function PerformancePanelEmpty({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex min-h-[260px] items-center justify-center px-5 py-10 text-center",
                className,
            )}
        >
            <p className="max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
                {children}
            </p>
        </div>
    );
}

/** Matches the height of a loaded chart card body. */
export function PerformanceChartSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="animate-pulse px-2 pb-2 pt-3 sm:px-4 sm:pb-3"
        >
            <div className="h-[280px] rounded-xl bg-muted/50" />
        </div>
    );
}
