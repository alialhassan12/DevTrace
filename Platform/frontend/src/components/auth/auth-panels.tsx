import { cn } from "@/lib/utils";

const rows = [
  { method: "GET", route: "/v1/orders", status: 200, ms: "42" },
  { method: "POST", route: "/v1/auth/token", status: 201, ms: "18" },
  { method: "GET", route: "/v1/orders/:id", status: 500, ms: "132" },
];

/**
 * The login panel keeps the product in the room: a slice of the request feed,
 * drawn from the same event shape the console shows.
 */
export function LoginFeed() {
  return (
    <div className="rounded-2xl bg-foreground/[0.08] p-4">
      <div className="flex items-baseline justify-between gap-3 pb-3 text-[12px] text-foreground/70">
        <span>orders-api</span>
        <span className="nums">40 / 50 in batch</span>
      </div>

      <ul className="space-y-2.5">
        {rows.map((row) => (
          <li
            key={row.route}
            className="flex items-baseline gap-3 text-[13px]"
          >
            <span className="w-11 shrink-0 text-foreground/70">
              {row.method}
            </span>
            <span className="min-w-0 flex-1 truncate text-foreground/90">
              {row.route}
            </span>
            <span
              className={cn(
                "nums shrink-0 font-medium",
                row.status >= 500 ? "text-destructive" : "text-foreground/70",
              )}
            >
              {row.status}
            </span>
            <span className="nums w-14 shrink-0 text-right text-foreground/70">
              {row.ms} ms
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Signup shows one event in full, so the first thing a new account sees is the
 * payload it is about to receive.
 */
export function SignupEvent() {
  return (
    <div className="rounded-2xl bg-foreground/[0.08] p-4">
      <p className="pb-2 text-[12px] text-foreground/70">
        The event behind the row
      </p>
      <pre className="overflow-x-auto font-mono text-[11.5px] leading-6 text-foreground/85">
        <code>{`{
  "method": "GET",
  "route": "/v1/orders/:id",
  "status": 200,
  "durationMs": 42,
  "batch": { "size": 40, "limit": 50 },
  "flush": "after response"
}`}</code>
      </pre>
    </div>
  );
}
