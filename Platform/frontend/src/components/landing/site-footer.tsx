const links = [
  { href: "#console", label: "Console" },
  { href: "#how", label: "How it works" },
  { href: "#limits", label: "Defaults" },
  { href: "#questions", label: "Questions" },
  { href: "#install", label: "Install" },
];

export function SiteFooter() {
  return (
    <footer className="shell pb-10 pt-20 md:pt-28">
      <div className="frame">
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[14px] text-muted-foreground">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={
                link.href === "#install"
                  ? "hidden transition-colors hover:text-foreground sm:inline"
                  : "transition-colors hover:text-foreground"
              }
            >
              {link.label}
            </a>
          ))}
        </nav>

        <p
          aria-hidden="true"
          className="wordmark mt-10 select-none text-foreground"
        >
          DevTrace<span className="text-primary">.</span>
        </p>

        <div className="mt-8 flex flex-col items-center gap-2 text-center text-[13px] leading-6 text-muted-foreground sm:flex-row sm:justify-center sm:gap-3">
          <p>Request tracing for your apps</p>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <p>Event schema v1</p>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <p>Version 0.1.0</p>
        </div>
      </div>
    </footer>
  );
}
