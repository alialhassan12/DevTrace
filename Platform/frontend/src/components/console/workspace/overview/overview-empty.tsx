import { Radio } from "lucide-react";
import { CopyButton } from "@/src/components/copy-button";
import type { OverviewProject } from "@/src/types/overview";

/** First-run state: the project exists but has never received an event. */
export function OverviewEmpty({
    project,
    ingestUrl,
}: {
    project: OverviewProject;
    ingestUrl: string;
}) {
    return (
        <div className="mt-7 rounded-2xl border border-dashed border-border px-6 py-14 text-center sm:py-16">
            <span
                aria-hidden="true"
                className="mx-auto grid size-11 place-items-center rounded-full bg-primary/20"
            >
                <Radio className="size-5" strokeWidth={1.75} />
            </span>
            <h2 className="mt-4 text-[18px] font-medium tracking-tight">
                Waiting for the first request
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-foreground/70">
                Send events from your service using the API key shown when this
                project was created, then press Refresh to see them here.
            </p>

            <div className="mx-auto mt-6 max-w-lg rounded-xl border border-border bg-muted/60 p-3.5 text-left">
                <p className="text-[11.5px] text-muted-foreground">
                    Ingest endpoint
                </p>
                <div className="mt-1.5 flex items-center gap-3">
                    <code className="min-w-0 flex-1 truncate font-mono text-[12.5px]">
                        {ingestUrl}
                    </code>
                    <CopyButton
                        text={ingestUrl}
                        className="bg-foreground text-background hover:bg-foreground/90"
                    />
                </div>
            </div>

            <p className="mx-auto mt-5 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
                Using key prefix{" "}
                <code className="font-mono text-foreground/70">
                    {project.api_key_prefix}…
                </code>
                . The full key is only shown once at creation and cannot be
                recovered.
            </p>
        </div>
    );
}
