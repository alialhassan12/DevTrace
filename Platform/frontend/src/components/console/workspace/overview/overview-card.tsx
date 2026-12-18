import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One bordered card with a header strip, shared by the Overview panels. */
export function OverviewCard({
    title,
    meta,
    children,
    className,
}: {
    title: string;
    meta?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn(
                "min-w-0 overflow-hidden rounded-2xl border border-border bg-card",
                className,
            )}
        >
            <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="text-[14px] font-medium tracking-tight">
                    {title}
                </h2>
                {meta ? (
                    <p className="nums shrink-0 text-[11.5px] text-muted-foreground">
                        {meta}
                    </p>
                ) : null}
            </div>
            {children}
        </section>
    );
}
