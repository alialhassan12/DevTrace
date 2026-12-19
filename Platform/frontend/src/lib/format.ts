const countFormat = new Intl.NumberFormat("en-US");
const decimalFormats = new Map<number, Intl.NumberFormat>();

function decimalFormat(digits: number) {
    let format = decimalFormats.get(digits);
    if (!format) {
        format = new Intl.NumberFormat("en-US", {
            minimumFractionDigits: 0,
            maximumFractionDigits: digits,
        });
        decimalFormats.set(digits, format);
    }
    return format;
}

/** Whole counts with thousands separators. */
export const formatCount = (value: number) => countFormat.format(value);

/** A number trimmed to at most `digits` fraction digits (no trailing zeros). */
export const formatDecimal = (value: number, digits = 2) =>
    decimalFormat(digits).format(value);

/** Laravel may send microseconds; trim them so every engine parses the date. */
const parseDate = (value: string) =>
    new Date(value.replace(/\.(\d{3})\d+/, ".$1"));

const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
});

/** Local date + time, e.g. "Dec 18, 14:03:22". */
export function formatDateTime(value: string | null | undefined) {
    if (!value) return "—";
    const date = parseDate(value);
    return Number.isNaN(date.getTime()) ? "—" : dateTimeFormat.format(date);
}

/** "Last seen 12s ago", coarse enough to stay calm between polls. */
export function formatLastSeen(value: string | null | undefined) {
    if (!value) return "Waiting for events";
    const time = parseDate(value).getTime();
    if (Number.isNaN(time)) return "Waiting for events";

    const seconds = Math.max(0, Math.round((Date.now() - time) / 1000));
    if (seconds < 10) return "Last seen just now";
    if (seconds < 60) return `Last seen ${seconds}s ago`;
    if (seconds < 3600) return `Last seen ${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `Last seen ${Math.floor(seconds / 3600)}h ago`;
    return `Last seen ${Math.floor(seconds / 86400)}d ago`;
}

export function formatMsAmount(value: number) {
    if (value >= 1000) return decimalFormat(2).format(value / 1000);
    return decimalFormat(value >= 100 ? 0 : 2).format(value);
}

export function formatMsUnit(value: number) {
    return value >= 1000 ? "s" : "ms";
}

/** e.g. "42.3 ms", "1.24 s", or "—" when there is no sample. */
export function formatMs(value: number | null | undefined) {
    if (value === null || value === undefined) return "—";
    return `${formatMsAmount(value)} ${formatMsUnit(value)}`;
}

const byteFormat = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
});

/** e.g. "512 B", "1.4 KB", "2.1 MB". */
export function formatBytes(value: number | null | undefined) {
    if (value === null || value === undefined) return "—";
    if (value < 1024) return `${formatCount(value)} B`;
    if (value < 1024 ** 2) return `${byteFormat.format(value / 1024)} KB`;
    if (value < 1024 ** 3) {
        return `${byteFormat.format(value / 1024 ** 2)} MB`;
    }
    return `${byteFormat.format(value / 1024 ** 3)} GB`;
}

/** Dot colour shared by status cells and error rows. */
export function statusDotClass(
    statusCode: number | null | undefined,
    outcome?: string | null,
) {
    if (outcome === "error" || (statusCode ?? 0) >= 500) return "bg-destructive";
    if (outcome === "aborted") return "bg-muted-foreground/70";
    if ((statusCode ?? 0) >= 400) return "bg-muted-foreground";
    return "bg-primary";
}
