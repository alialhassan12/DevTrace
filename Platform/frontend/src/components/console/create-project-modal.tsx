"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, TriangleAlert, X } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { FormField } from "@/src/components/auth/form-field";
import { CopyButton } from "@/src/components/copy-button";
import {
    createProjectSchema,
    type createProjectFormData,
} from "@/src/schemas/projects/createProjectSchema";
import { useCreateProject } from "@/src/hooks/useProjects";
import { getDefaultEnvironment } from "@/src/types/environment";
import type { CreatedProject } from "@/src/types/project";

/**
 * Creates a project and then hands over its API key. The key step is not
 * optional: the server keeps only a hash, so this is the one moment it exists
 * in readable form.
 */
export function CreateProjectModal({ onClose }: { onClose: () => void }) {
    const router = useRouter();
    const panelRef = useRef<HTMLDivElement>(null);
    const isPendingRef = useRef(false);
    const [created, setCreated] = useState<CreatedProject | null>(null);

    const {
        mutateAsync: createProject,
        isPending,
        error,
        reset: resetMutation,
    } = useCreateProject();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<createProjectFormData>({
        resolver: zodResolver(createProjectSchema),
        defaultValues: { name: "" },
    });

    useEffect(() => {
        isPendingRef.current = isPending;
    }, [isPending]);

    // Focus the first control, keep Tab inside the panel, close on Escape, and
    // hold the page still while the dialog is open.
    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusables = () =>
            Array.from(
                panelRef.current?.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ) ?? [],
            );

        const focusTimer = window.setTimeout(() => {
            // Prefer the text field over the close button in the corner.
            const firstInput =
                panelRef.current?.querySelector<HTMLInputElement>("input");
            (firstInput ?? focusables()[0])?.focus();
        }, 0);

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                if (!isPendingRef.current) onClose();
                return;
            }

            if (event.key !== "Tab") return;

            const items = focusables();
            if (items.length === 0) return;

            const first = items[0];
            const last = items[items.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", onKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.();
        };
    }, [onClose]);

    const close = () => {
        if (isPending) return;
        onClose();
    };

    const continueToOverview = () => {
        if (!created) return;
        const defaultEnvironment = getDefaultEnvironment(created.environments);
        const query = defaultEnvironment
            ? `?environment_id=${encodeURIComponent(defaultEnvironment.id)}`
            : "";

        onClose();
        router.push(`/console/${created.id}/workspace/overview${query}`);
    };

    const onSubmit = async (data: createProjectFormData) => {
        try {
            const project = await createProject(data);
            setCreated(project);
        } catch {
            // The message lives in the mutation state and renders below the form.
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-4 backdrop-blur-[2px] sm:items-center"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) close();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-project-title"
                className="max-h-[calc(100svh-2rem)] w-full max-w-[27rem] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.35)] sm:p-7"
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h2
                            id="create-project-title"
                            className="text-[19px] font-semibold leading-tight tracking-[-0.02em]"
                        >
                            {created ? "Project created" : "New project"}
                        </h2>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/70">
                            {created
                                ? "Copy the key now and put it in your SDK's configuration."
                                : "A project groups the events from one service. You get an API key to send them with."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={close}
                        aria-label="Close"
                        className="-mr-1.5 -mt-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                </div>

                {created ? (
                    <div className="mt-6">
                        <div className="flex items-center gap-2">
                            <span
                                aria-hidden="true"
                                className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/25 text-foreground"
                            >
                                <KeyRound className="size-3.5" strokeWidth={1.75} />
                            </span>
                            <p className="truncate text-[13.5px] font-medium">
                                {created.name}
                            </p>
                        </div>

                        <div className="mt-3 rounded-xl border border-border bg-muted p-3">
                            <code className="block break-all font-mono text-[12.5px] leading-6 text-foreground">
                                {created.api_key}
                            </code>
                            <div className="mt-2 flex justify-end">
                                <CopyButton
                                    text={created.api_key}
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
                                This is the only time the key is shown. DevTrace
                                stores a hash, so it cannot be recovered later.
                            </span>
                        </p>

                        <button
                            type="button"
                            onClick={continueToOverview}
                            className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
                        >
                            Continue to overview
                        </button>
                    </div>
                ) : (
                    <form
                        noValidate
                        onSubmit={handleSubmit(onSubmit)}
                        onChange={() => {
                            if (error) resetMutation();
                        }}
                        className="mt-6 space-y-5"
                    >
                        <FormField
                            label="Project name"
                            placeholder="orders-api"
                            autoComplete="off"
                            error={errors.name?.message}
                            hint={
                                <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                                    A slug is generated from this name, for
                                    example <code className="font-mono">orders-api</code>.
                                </p>
                            }
                            {...register("name")}
                        />

                        {error ? (
                            <AuthNotice tone="error" title="Couldn't create the project">
                                {error}
                            </AuthNotice>
                        ) : null}

                        <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={close}
                                className="inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-muted"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isPending}
                                className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-[filter] hover:brightness-95 disabled:opacity-60"
                            >
                                {isPending ? "Creating…" : "Create project"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
