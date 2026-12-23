"use client";

import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { CopyButton } from "@/src/components/copy-button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { useError } from "@/src/hooks/workspace/useErrors";
import {
    formatBytes,
    formatDateTime,
    formatMs,
    statusDotClass,
} from "@/src/lib/format";
import type { ErrorDetail } from "@/src/types/error";
import type { RequestErrorPayload } from "@/src/types/request";
import { cn } from "@/lib/utils";
import { MethodBadge, OutcomePill } from "../requests/request-badges";

const headerClass =
    "border-b border-border px-5 pb-5 pt-5 pr-14 text-left sm:px-6";

export function ErrorDetailSheet({
    projectId,
    eventId,
    open,
    onClose,
}: {
    projectId: string;
    eventId: string | null;
    open: boolean;
    onClose: () => void;
}) {
    const { data, isPending, isError, error, refetch, isFetching } =
        useError(projectId, eventId);

    return (
        <Sheet
            open={open && eventId !== null}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) onClose();
            }}
        >
            <SheetContent
                side="right"
                className="max-w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
            >
                {isPending && eventId ? <DetailLoading /> : null}

                {isError ? (
                    <DetailError
                        error={error}
                        isFetching={isFetching}
                        onRetry={() => refetch()}
                    />
                ) : null}

                {data && !isError ? <DetailContent detail={data} /> : null}
            </SheetContent>
        </Sheet>
    );
}

function DetailLoading() {
    return (
        <>
            <SheetHeader className={headerClass}>
                <p className="text-[11.5px] font-medium text-muted-foreground">
                    Error detail
                </p>
                <SheetTitle className="mt-0.5 text-[18px] font-semibold tracking-tight">
                    Loading error…
                </SheetTitle>
                <SheetDescription className="sr-only">
                    Loading the selected error details.
                </SheetDescription>
            </SheetHeader>

            <div
                aria-hidden="true"
                className="min-h-0 flex-1 animate-pulse space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
            >
                <div className="flex items-center gap-2">
                    <div className="h-6 w-14 rounded-md bg-muted" />
                    <div className="h-6 w-16 rounded-full bg-muted" />
                    <div className="h-6 w-20 rounded-full bg-muted" />
                </div>
                <div className="h-4 w-2/3 rounded-full bg-muted" />
                <div className="h-28 rounded-xl bg-muted" />
                <div className="space-y-5">
                    {[0, 1].map((section) => (
                        <div key={section}>
                            <div className="h-3 w-16 rounded-full bg-muted" />
                            <div className="mt-2 space-y-4 rounded-xl border border-border p-4">
                                {[0, 1, 2].map((row) => (
                                    <div
                                        key={row}
                                        className="flex items-center justify-between gap-4"
                                    >
                                        <div className="h-3 w-20 rounded-full bg-muted" />
                                        <div className="h-3 w-28 max-w-[50%] rounded-full bg-muted" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

function DetailError({
    error,
    isFetching,
    onRetry,
}: {
    error: string;
    isFetching: boolean;
    onRetry: () => void;
}) {
    return (
        <>
            <SheetHeader className={headerClass}>
                <p className="text-[11.5px] font-medium text-muted-foreground">
                    Error detail
                </p>
                <SheetTitle className="mt-0.5 text-[18px] font-semibold tracking-tight">
                    Couldn&apos;t load this error
                </SheetTitle>
                <SheetDescription className="sr-only">
                    The selected error details could not be loaded.
                </SheetDescription>
            </SheetHeader>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                <AuthNotice tone="error" title="Error unavailable">
                    {error}
                </AuthNotice>
                <button
                    type="button"
                    onClick={onRetry}
                    disabled={isFetching}
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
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
            </div>
        </>
    );
}

function DetailContent({ detail }: { detail: ErrorDetail }) {
    const label = detail.route ?? detail.path ?? "Unknown request";
    const distinctPath = Boolean(
        detail.route && detail.path && detail.route !== detail.path,
    );
    const sdk =
        [detail.sdk_name, detail.sdk_version].filter(Boolean).join(" ") || "—";

    return (
        <>
            <SheetHeader className={headerClass}>
                <div className="flex flex-wrap items-center gap-2">
                    <MethodBadge method={detail.method} />
                    <span className="nums inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 text-[11.5px] font-medium">
                        <span
                            aria-hidden="true"
                            className={cn(
                                "size-1.5 rounded-full",
                                statusDotClass(
                                    detail.status_code,
                                    detail.outcome,
                                ),
                            )}
                        />
                        {detail.status_code ?? "—"}
                    </span>
                    <OutcomePill outcome={detail.outcome} />
                    <span className="nums ml-auto text-[12px] text-muted-foreground">
                        {formatMs(detail.duration_ms)}
                    </span>
                </div>

                <SheetTitle className="mt-3 break-all font-mono text-[15px] font-medium leading-snug tracking-tight">
                    {label}
                </SheetTitle>
                {distinctPath ? (
                    <p className="break-all font-mono text-[11.5px] leading-relaxed text-muted-foreground">
                        {detail.path}
                    </p>
                ) : null}
                <SheetDescription className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                    Received {formatDateTime(detail.received_at)} · Event{" "}
                    <span className="break-all font-mono">
                        {detail.event_id}
                    </span>
                </SheetDescription>
            </SheetHeader>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                <div className="space-y-6">
                    {detail.error ? (
                        <ErrorPanel error={detail.error} />
                    ) : (
                        <NoExceptionPanel
                            statusCode={detail.status_code}
                            outcome={detail.outcome}
                        />
                    )}

                    <DetailSection title="Timing">
                        <DetailRow label="Received">
                            {formatDateTime(detail.received_at)}
                        </DetailRow>
                        <DetailRow label="Occurred">
                            {formatDateTime(detail.occurred_at)}
                        </DetailRow>
                        <DetailRow label="Duration">
                            {formatMs(detail.duration_ms)}
                        </DetailRow>
                        <DetailRow label="Outcome">
                            <span className="capitalize">
                                {detail.outcome}
                            </span>
                        </DetailRow>
                    </DetailSection>

                    <DetailSection title="Request">
                        <DetailRow label="Route" mono>
                            {detail.route ?? "—"}
                        </DetailRow>
                        <DetailRow label="Path" mono>
                            {detail.path ?? "—"}
                        </DetailRow>
                        <DetailRow label="Request ID">
                            <CopyableValue value={detail.request_id} />
                        </DetailRow>
                        <DetailRow label="Event ID">
                            <CopyableValue value={detail.event_id} />
                        </DetailRow>
                        <DetailRow label="Schema">
                            v{detail.schema_version}
                        </DetailRow>
                    </DetailSection>

                    <DetailSection title="Client">
                        <DetailRow label="Environment">
                            {detail.environment ?? "—"}
                        </DetailRow>
                        <DetailRow label="SDK">{sdk}</DetailRow>
                        <DetailRow label="Host" mono>
                            {detail.host_name ?? "—"}
                        </DetailRow>
                        <DetailRow label="User agent">
                            <span className="break-words text-[12px] leading-relaxed">
                                {detail.user_agent ?? "—"}
                            </span>
                        </DetailRow>
                        <DetailRow label="Request size">
                            {formatBytes(detail.request_size_bytes)}
                        </DetailRow>
                        <DetailRow label="Response size">
                            {formatBytes(detail.response_size_bytes)}
                        </DetailRow>
                    </DetailSection>
                </div>
            </div>
        </>
    );
}

function ErrorPanel({ error }: { error: RequestErrorPayload }) {
    return (
        <section className="rounded-xl border border-destructive/25 bg-destructive/[0.06] p-4">
            <p className="text-[11.5px] font-medium text-destructive">
                Exception
            </p>
            <p className="mt-1.5 break-words text-[13px] font-medium text-foreground">
                {error.name ?? "Error"}
            </p>
            {error.message ? (
                <p className="mt-1 break-words text-[12.5px] leading-relaxed text-foreground/80">
                    {error.message}
                </p>
            ) : null}
            {error.stack ? (
                <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-destructive/20 bg-background/70 p-3 font-mono text-[11px] leading-relaxed text-foreground/80">
                    {error.stack}
                </pre>
            ) : null}
        </section>
    );
}

function NoExceptionPanel({
    statusCode,
    outcome,
}: {
    statusCode: number | null;
    outcome: string;
}) {
    const description =
        statusCode !== null && statusCode >= 500
            ? `This request returned HTTP ${statusCode} and is classified as an error, but no exception was captured by the SDK.`
            : outcome === "error"
              ? "This request was marked as an error, but no exception payload was captured by the SDK."
              : "No exception payload was captured for this event.";

    return (
        <section className="rounded-xl border border-destructive/25 bg-destructive/[0.06] p-4">
            <p className="text-[11.5px] font-medium text-destructive">
                No exception payload
            </p>
            <p className="mt-1.5 break-words text-[12.5px] leading-relaxed text-foreground/80">
                {description}
            </p>
        </section>
    );
}

function DetailSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <section>
            <h3 className="text-[12px] font-medium text-foreground/75">
                {title}
            </h3>
            <dl className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {children}
            </dl>
        </section>
    );
}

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
        <div className="grid grid-cols-[6.25rem_minmax(0,1fr)] items-start gap-3 px-4 py-2.5 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
            <dt className="text-[11.5px] leading-relaxed text-muted-foreground">
                {label}
            </dt>
            <dd
                className={cn(
                    "min-w-0 break-words text-[12.5px] leading-relaxed text-foreground/90",
                    mono && "font-mono text-[11.5px]",
                )}
            >
                {children}
            </dd>
        </div>
    );
}

function CopyableValue({ value }: { value: string | null | undefined }) {
    if (!value) return <>—</>;

    return (
        <span className="flex min-w-0 items-start gap-2">
            <span className="min-w-0 break-all font-mono text-[11.5px] leading-relaxed">
                {value}
            </span>
            <CopyButton
                text={value}
                label="Copy"
                className="h-6 shrink-0 gap-1 bg-muted px-2 text-[11px] text-foreground hover:bg-muted/70"
            />
        </span>
    );
}
