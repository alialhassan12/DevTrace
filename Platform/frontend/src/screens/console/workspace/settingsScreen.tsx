"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { WorkspaceShell } from "@/src/components/console/workspace/workspace-shell";
import { ApiKeySection } from "@/src/components/console/workspace/settings/api-key-section";
import { DangerZoneSection } from "@/src/components/console/workspace/settings/danger-zone-section";
import { EnvironmentsSection } from "@/src/components/console/workspace/settings/environments-section";
import { GeneralSection } from "@/src/components/console/workspace/settings/general-section";
import {
    SettingsNav,
    type SettingsSectionId,
} from "@/src/components/console/workspace/settings/settings-nav";
import { useProjectSettings } from "@/src/hooks/workspace/useSettings";
import { cn } from "@/lib/utils";

export function SettingsScreen({ projectId }: { projectId: string }) {
    const [section, setSection] = useState<SettingsSectionId>("general");
    const { data: project, isPending, isError, error, refetch, isFetching } =
        useProjectSettings(projectId);

    return (
        <WorkspaceShell
            projectId={projectId}
            projectName={project?.name}
            projectSlug={project?.slug}
            projectLoading={isPending}
        >
            <div className="shell flex-1 pb-16 pt-8 md:pt-10">
                <div className="frame">
                    <div className="min-w-0">
                        <h1 className="text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
                            Settings
                        </h1>
                        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                            Manage project details, environments, API access,
                            and deletion.
                        </p>
                    </div>

                    {isPending ? <SettingsSkeleton /> : null}

                    {isError && !project ? (
                        <div className="mt-7 max-w-xl">
                            <AuthNotice
                                tone="error"
                                title="Couldn't load project settings"
                            >
                                {error}
                            </AuthNotice>
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => refetch()}
                                    disabled={isFetching}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                >
                                    <RefreshCw
                                        className={cn(
                                            "size-3.5",
                                            isFetching && "animate-spin",
                                        )}
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                    {isFetching ? "Retrying…" : "Try again"}
                                </button>
                                <Link
                                    href="/console"
                                    className="inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    All projects
                                </Link>
                            </div>
                        </div>
                    ) : null}

                    {project ? (
                        <>
                            {isError ? (
                                <div
                                    role="status"
                                    className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-2.5 text-[12.5px]"
                                >
                                    <p className="min-w-0 text-foreground/75">
                                        {"Couldn't refresh project settings. "}
                                        {error}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => refetch()}
                                        disabled={isFetching}
                                        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[12px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                    >
                                        <RefreshCw
                                            className={cn(
                                                "size-3",
                                                isFetching && "animate-spin",
                                            )}
                                            strokeWidth={2}
                                            aria-hidden="true"
                                        />
                                        Try again
                                    </button>
                                </div>
                            ) : null}

                            <div className="mt-7 grid gap-5 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:items-start">
                                <SettingsNav
                                    active={section}
                                    onChange={setSection}
                                />
                                <div className="min-w-0">
                                    {section === "general" ? (
                                        <GeneralSection project={project} />
                                    ) : section === "environments" ? (
                                        <EnvironmentsSection
                                            projectId={projectId}
                                        />
                                    ) : section === "api-key" ? (
                                        <ApiKeySection
                                            projectId={projectId}
                                            apiKeyPrefix={
                                                project.api_key_prefix
                                            }
                                        />
                                    ) : (
                                        <DangerZoneSection
                                            projectId={projectId}
                                            projectName={project.name}
                                        />
                                    )}
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </div>
        </WorkspaceShell>
    );
}

function SettingsSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="mt-7 grid animate-pulse gap-5 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:items-start"
        >
            <div className="space-y-1.5 rounded-2xl border border-border bg-card p-1.5">
                {[0, 1, 2, 3].map((item) => (
                    <div key={item} className="h-9 rounded-xl bg-muted" />
                ))}
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="border-b border-border px-5 py-4">
                    <div className="h-4 w-24 rounded-full bg-muted" />
                </div>
                <div className="space-y-4 px-5 py-5">
                    {[0, 1, 2].map((row) => (
                        <div
                            key={row}
                            className="flex items-center justify-between gap-4"
                        >
                            <div className="h-3 w-20 rounded-full bg-muted" />
                            <div className="h-3 w-32 max-w-[50%] rounded-full bg-muted" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
