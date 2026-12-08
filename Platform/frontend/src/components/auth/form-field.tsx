"use client";

import { useId, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { Eye, EyeClosed } from "lucide-react";
import { cn } from "@/lib/utils";

type FormFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  /** Anything that belongs to the field: a password checklist, a note. */
  hint?: ReactNode;
};

/**
 * A filled field rather than an outlined one, so the form stays quiet against
 * the lime panel. Password fields carry their own reveal control.
 */
export function FormField({
  label,
  error,
  hint,
  className,
  type,
  ...props
}: FormFieldProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-foreground"
      >
        {label}
      </label>

      <div className="relative mt-1.5">
        <input
          id={id}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-11 w-full rounded-xl bg-muted px-3.5 text-[15px] text-foreground outline-none transition-[background-color,box-shadow]",
            "placeholder:text-foreground/65",
            "focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60",
            "aria-invalid:ring-2 aria-invalid:ring-destructive/50",
            isPassword && "pr-11",
            className,
          )}
          {...props}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground"
          >
            {revealed ? (
              <EyeClosed className="size-4" strokeWidth={1.75} />
            ) : (
              <Eye className="size-4" strokeWidth={1.75} />
            )}
          </button>
        ) : null}
      </div>

      {hint ? (
        <div id={`${id}-hint`} className="mt-2">
          {hint}
        </div>
      ) : null}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-[13px] leading-snug text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
