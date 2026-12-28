import type { ReactNode } from "react";
import { OverviewCard } from "@/src/components/console/workspace/overview/overview-card";
import { formatDateTime } from "@/src/lib/format";
import type { Project } from "@/src/types/project";
import { cn } from "@/lib/utils";

function DetailRow({
    label,
    children,
    mono = false,
}: {
    label: string;
    children: ReactNode;
    mono?: boolean;
}) {
    return (
        <div className="grid gap-1 px-5 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
            <dt className="text-[12px] text-muted-foreground">{label}</dt>
            <dd
                className={cn(
                    "min-w-0 break-words text-[13.5px] text-foreground/90",
                    mono && "font-mono text-[12.5px]",
                )}
            >
                {children}
            </dd>
        </div>
    );
}

export function GeneralSection({ project }: { project: Project }) {
    return (
        <OverviewCard title="General" meta="Project details">
            <dl className="divide-y divide-border">
                <DetailRow label="Name">{project.name}</DetailRow>
                <DetailRow label="Slug" mono>
                    /{project.slug}
                </DetailRow>
                <DetailRow label="Created at">
                    {formatDateTime(project.created_at)}
                </DetailRow>
            </dl>
        </OverviewCard>
    );
}
