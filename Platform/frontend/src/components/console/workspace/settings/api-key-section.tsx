"use client";

import { useEffect, useRef, useState } from "react";
import { KeyRound, TriangleAlert } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { OverviewCard } from "@/src/components/console/workspace/overview/overview-card";
import { CopyButton } from "@/src/components/copy-button";
import { useRegenerateApiKey } from "@/src/hooks/workspace/useSettings";
import { SettingsDialog } from "./settings-dialog";

export function ApiKeySection({
    projectId,
    apiKeyPrefix,
}: {
    projectId: string;
    apiKeyPrefix: string;
}) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [generatedKey, setGeneratedKey] = useState<string | null>(null);
    const doneButtonRef = useRef<HTMLButtonElement>(null);

    const {
        mutateAsync: regenerateApiKey,
        isPending,
        error,
        reset,
    } = useRegenerateApiKey(projectId);

    useEffect(() => {
        if (generatedKey) doneButtonRef.current?.focus();
    }, [generatedKey]);

    const openConfirm = () => {
        reset();
        setGeneratedKey(null);
        setConfirmOpen(true);
    };

    const closeDialog = () => {
        if (isPending) return;
        setConfirmOpen(false);
        setGeneratedKey(null);
        reset();
    };

    const confirmRegenerate = async () => {
        if (isPending) return;

        try {
            const result = await regenerateApiKey();
            setGeneratedKey(result.api_key);
        } catch {
            // The message lives in the mutation state and renders inside the dialog.
        }
    };

    return (
        <>
            <OverviewCard title="API key" meta="Ingestion authentication">
                <div className="px-5 py-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                            <p className="text-[13px] font-medium">Key prefix</p>
                            <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
                                Use this key to authenticate events sent to the
                                ingestion endpoint. For security, the full key
                                is only shown once when it is created or
                                regenerated.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openConfirm}
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-[13px] font-medium transition-colors hover:bg-muted"
                        >
                            <KeyRound
                                className="size-3.5"
                                strokeWidth={1.75}
                                aria-hidden="true"
                            />
                            Regenerate key
                        </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/50 px-4 py-3">
                        <code className="min-w-0 break-all font-mono text-[13px] text-foreground">
                            {apiKeyPrefix}
                        </code>
                        <span
                            aria-hidden="true"
                            className="font-mono text-[13px] tracking-[0.15em] text-muted-foreground"
                        >
                            ••••••••••••••••
                        </span>
                        <span className="sr-only">
                            The rest of the key is hidden.
                        </span>
                    </div>

                    <p className="mt-3 flex gap-2 text-[12.5px] leading-relaxed text-muted-foreground">
                        <TriangleAlert
                            className="mt-0.5 size-4 shrink-0 text-muted-foreground/70"
                            strokeWidth={1.75}
                            aria-hidden="true"
                        />
                        <span>
                            Regenerating replaces this key immediately. Any
                            service still using the old key will no longer be
                            able to send events.
                        </span>
                    </p>
                </div>
            </OverviewCard>

            {confirmOpen ? (
                generatedKey ? (
                    <SettingsDialog
                        titleId="api-key-regenerated-title"
                        title="New API key"
                        description="Copy the key now and update your service's configuration."
                        onClose={closeDialog}
                    >
                        <div className="mt-6">
                            <div className="rounded-xl border border-border bg-muted p-3">
                                <code className="block break-all font-mono text-[12.5px] leading-6 text-foreground">
                                    {generatedKey}
                                </code>
                                <div className="mt-2 flex justify-end">
                                    <CopyButton
                                        text={generatedKey}
                                        label="Copy key"
                                        className="bg-foreground text-background hover:bg-foreground/90"
                                    />
                                </div>
                            </div>

                            <p className="mt-3 flex gap-2 text-[12.5px] leading-relaxed text-foreground/70">
                                <TriangleAlert
                                    className="mt-0.5 size-4 shrink-0 text-foreground/60"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />
                                <span>
                                    This is the only time the new key is shown.
                                    DevTrace stores a hash, so it cannot be
                                    recovered later.
                                </span>
                            </p>

                            <button
                                ref={doneButtonRef}
                                type="button"
                                onClick={closeDialog}
                                className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
                            >
                                Done
                            </button>
                        </div>
                    </SettingsDialog>
                ) : (
                    <SettingsDialog
                        titleId="api-key-confirm-title"
                        title="Regenerate API key?"
                        description="The old key will stop working immediately. After a new key is generated, you must use the new key instead in every service that sends events to this project."
                        onClose={closeDialog}
                        busy={isPending}
                    >
                        <div className="mt-6">
                            {error ? (
                                <AuthNotice
                                    tone="error"
                                    title="Couldn't regenerate the API key"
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
                                    onClick={confirmRegenerate}
                                    disabled={isPending}
                                    className="inline-flex h-10 items-center justify-center rounded-full border border-destructive/25 bg-destructive/10 px-5 text-[14px] font-medium text-destructive transition-colors hover:bg-destructive/20 disabled:opacity-60"
                                >
                                    {isPending
                                        ? "Regenerating…"
                                        : "Regenerate key"}
                                </button>
                            </div>
                        </div>
                    </SettingsDialog>
                )
            ) : null}
        </>
    );
}
