"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The single primary action on an auth screen. */
export function AuthSubmit({
  children,
  className,
  ...props
}: ComponentProps<"button">)    {
  return (
    <button
      type="submit"
      className={cn(
        "inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[filter] hover:brightness-95 disabled:opacity-60",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
