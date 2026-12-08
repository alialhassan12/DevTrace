import { ThemeToggle } from "../theme-toggle";

const links = [
  { href: "#console", label: "Console" },
  { href: "#how", label: "How it works" },
  { href: "#limits", label: "Defaults" },
  { href: "#questions", label: "Questions" },
];

export function SiteHeader() {
  return (
    <header className="shell relative z-20">
      <div className="frame flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-8">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2 text-[17px] font-semibold tracking-tight"
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-primary"
            />
            DevTrace
          </a>
          <nav className="hidden items-center gap-7 text-[14px] text-muted-foreground md:flex">
            {links.slice(0, 3).map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#questions"
              className="hidden transition-colors hover:text-foreground lg:inline"
            >
              Questions
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <a
            href="/auth/login"
            className="inline-flex h-9 items-center rounded-full px-3 text-[14px] font-medium text-foreground transition-colors hover:bg-muted sm:px-4"
          >
            Log in
          </a>
          <a
            href="/auth/signup"
            className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
          >
            Create account
          </a>
        </div>
      </div>
    </header>
  );
}
