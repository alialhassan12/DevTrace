import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type AuthNoticeTone = "info" | "error";

/**
 * Form-level feedback shown under an auth form, such as a server response.
 * The error tone uses the destructive palette for rejected credentials or a
 * taken email; the default stays quiet so it never competes with the form.
 */
export function AuthNotice({
  title,
  children,
  tone = "info",
  className,
}: {
  title: string;
  children: ReactNode;
  tone?: AuthNoticeTone;
  className?: string;
}) {
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-atomic="true"
      className={cn(
        "mt-5 rounded-xl px-4 py-3.5",
        isError
          ? "border border-destructive/25 bg-destructive/[0.07]"
          : "bg-muted",
        className,
      )}
    >
      <div className={cn(isError && "flex gap-3")}>
        {isError ? (
          <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-destructive/15 text-destructive">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7.5v5" />
              <path d="M12 16.5h.01" />
            </svg>
          </span>
        ) : null}

        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-foreground">{title}</p>
          <p
            className={cn(
              "mt-1 text-[13px] leading-relaxed",
              isError ? "text-foreground/75" : "text-[13.5px] text-foreground/75",
            )}
          >
            {children}
          </p>
        </div>
      </div>
    </div>
  );
}
