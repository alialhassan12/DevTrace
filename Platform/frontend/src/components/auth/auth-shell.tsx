import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "../theme-toggle";

export type AuthPanel = {
  heading: string;
  blurb: string;
  points: readonly string[];
  visual: ReactNode;
};

type AuthShellProps = {
  panel: AuthPanel;
  title: string;
  description: string;
  children: ReactNode;
  switchPrompt: ReactNode;
};

/**
 * The frame both auth screens share: a lime field on the left that keeps the
 * product in view, and a quiet column on the right where the form sits.
 */
export function AuthShell({
  panel,
  title,
  description,
  children,
  switchPrompt,
}: AuthShellProps) {
  return (
    <div className="grid min-h-svh flex-1 bg-background md:grid-cols-2">
      <aside className="on-lime hidden md:flex md:flex-col md:px-8 lg:px-12 xl:px-16">
        <div className="flex h-[76px] shrink-0 items-center">
          <Link
            href="/"
            className="flex w-fit items-center gap-2 text-[17px] font-semibold tracking-tight"
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-foreground"
            />
            DevTrace
          </Link>
        </div>

        <div className="flex flex-1 flex-col justify-center py-8">
          <div className="max-w-[27rem]">
            <p className="text-[clamp(1.9rem,2.5vw,2.5rem)] font-semibold leading-[1.06] tracking-[-0.03em] [text-wrap:balance]">
              {panel.heading}
            </p>
            <p className="mt-4 text-[15.5px] leading-relaxed text-foreground/80">
              {panel.blurb}
            </p>

            <div className="mt-8 hidden lg:block">{panel.visual}</div>

            <ul className="mt-8 space-y-3">
              {panel.points.map((point) => (
                <li
                  key={point}
                  className="flex gap-3 text-[14.5px] leading-relaxed text-foreground/80"
                >
                  <span
                    aria-hidden="true"
                    className="mt-[9px] size-1.5 shrink-0 rounded-full bg-foreground/60"
                  />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="shrink-0 pb-8 text-[12.5px] text-foreground/70">
          Event schema v1 · 50 events or five seconds
        </p>
      </aside>

      <div className="flex min-h-svh flex-col">
        <div className="flex h-[76px] shrink-0 items-center justify-between gap-3 px-5 sm:px-8 lg:px-10">
          <Link
            href="/"
            className="flex w-fit items-center gap-2 text-[16px] font-semibold tracking-tight md:hidden"
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-primary"
            />
            DevTrace
          </Link>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="flex flex-1 justify-center px-5 pb-16 pt-8 sm:px-8 md:items-center md:pt-0 lg:px-10">
          <div className="w-full max-w-[26rem]">
            <h1 className="text-[clamp(1.6rem,2.2vw,2rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
              {title}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground/70">
              {description}
            </p>

            <div className="mt-8">{children}</div>

            <div className="mt-6 text-[14px] text-foreground/70">
              {switchPrompt}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
