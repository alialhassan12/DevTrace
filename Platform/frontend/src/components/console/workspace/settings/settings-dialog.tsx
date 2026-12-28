"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Small modal used by the settings sections. Keeps Tab inside the panel,
 * closes on Escape or backdrop click, and holds the page still while open.
 */
export function SettingsDialog({
    titleId,
    title,
    description,
    onClose,
    busy = false,
    children,
}: {
    titleId: string;
    title: string;
    description?: ReactNode;
    onClose: () => void;
    busy?: boolean;
    children: ReactNode;
}) {
    const panelRef = useRef<HTMLDivElement>(null);
    const busyRef = useRef(busy);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        busyRef.current = busy;
    }, [busy]);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusables = () =>
            Array.from(
                panelRef.current?.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ) ?? [],
            );

        const focusTimer = window.setTimeout(() => {
            // Prefer a text field when one is present, otherwise the first control.
            const firstInput =
                panelRef.current?.querySelector<HTMLInputElement>("input");
            (firstInput ?? focusables()[0])?.focus();
        }, 0);

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                if (!busyRef.current) onCloseRef.current();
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
    }, []);

    const close = () => {
        if (busy) return;
        onClose();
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
                aria-labelledby={titleId}
                className="max-h-[calc(100svh-2rem)] w-full max-w-[27rem] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.35)] sm:p-7"
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="text-[19px] font-semibold leading-tight tracking-[-0.02em]"
                        >
                            {title}
                        </h2>
                        {description ? (
                            <div className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/70">
                                {description}
                            </div>
                        ) : null}
                    </div>

                    <button
                        type="button"
                        onClick={close}
                        disabled={busy}
                        aria-label="Close"
                        className="-mr-1.5 -mt-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                    >
                        <X
                            className="size-4"
                            strokeWidth={1.75}
                            aria-hidden="true"
                        />
                    </button>
                </div>

                {children}
            </div>
        </div>
    );
}
