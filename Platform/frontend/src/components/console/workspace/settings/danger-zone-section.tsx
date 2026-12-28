"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, TriangleAlert } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { useDeleteProject } from "@/src/hooks/workspace/useSettings";
import { SettingsDialog } from "./settings-dialog";

export function DangerZoneSection({
    projectId,
    projectName,
}: {
    projectId: string;
    projectName: string;
}) {
    const router = useRouter();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const {
        mutateAsync: deleteProject,
        isPending,
        error,
        reset,
    } = useDeleteProject(projectId);

    const openConfirm = () => {
        reset();
        setConfirmOpen(true);
    };

    const closeDialog = () => {
        if (isPending) return;
        setConfirmOpen(false);
        reset();
    };

    const confirmDelete = async () => {
        if (isPending) return;

        try {
            await deleteProject();
            setConfirmOpen(false);
            router.replace("/console");
        } catch {
            // The message lives in the mutation state and renders inside the dialog.
        }
    };

    return (
        <>
            <section className="overflow-hidden rounded-2xl border border-destructive/25 bg-card">
                <div className="flex items-baseline justify-between gap-3 border-b border-destructive/20 px-5 py-4">
                    <h2 className="flex items-center gap-2 text-[14px] font-medium tracking-tight text-destructive">
                        <TriangleAlert
                            className="size-4"
                            strokeWidth={1.75}
                            aria-hidden="true"
                        />
                        Danger zone
                    </h2>
                </div>

                <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <p className="text-[13px] font-medium">
                            Delete project
                        </p>
                        <p className="mt-1 max-w-prose text-[12.5px] leading-relaxed text-muted-foreground">
                            Permanently delete this project, its API key, and
                            all of its monitoring events. This action cannot be
                            undone.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openConfirm}
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-destructive/25 bg-destructive/10 px-3.5 text-[13px] font-medium text-destructive transition-colors hover:bg-destructive/20"
                    >
                        <Trash2
                            className="size-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                        />
                        Delete project
                    </button>
                </div>
            </section>

            {confirmOpen ? (
                <SettingsDialog
                    titleId="delete-project-title"
                    title="Delete project?"
                    description={
                        <>
                            This will permanently delete{" "}
                            <span className="font-medium text-foreground">
                                {projectName}
                            </span>
                            , along with its API key and all monitoring events.
                            This action cannot be undone.
                        </>
                    }
                    onClose={closeDialog}
                    busy={isPending}
                >
                    <div className="mt-6">
                        {error ? (
                            <AuthNotice
                                tone="error"
                                title="Couldn't delete the project"
                                className="mt-0 mb-5"
                            >
                                {error}
                            </AuthNotice>
                        ) : null}

                        <div className="flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={closeDialog}
                                disabled={isPending}
                                className="inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={confirmDelete}
                                disabled={isPending}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-destructive/25 bg-destructive/10 px-5 text-[14px] font-medium text-destructive transition-colors hover:bg-destructive/20 disabled:opacity-60"
                            >
                                {isPending ? "Deleting…" : "Delete project"}
                            </button>
                        </div>
                    </div>
                </SettingsDialog>
            ) : null}
        </>
    );
}
