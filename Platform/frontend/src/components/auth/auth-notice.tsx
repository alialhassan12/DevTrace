import type { ReactNode } from "react";

/**
 * Shown after a form passes validation, while there is no auth API behind the
 * button. It says so plainly instead of pretending a session started.
 */
export function AuthNotice({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="mt-5 rounded-xl bg-muted px-4 py-3.5 text-[13.5px] leading-relaxed text-foreground/75"
    >
      <p className="font-medium text-foreground">{title}</p>
      <p className="mt-1">{children}</p>
    </div>
  );
}
