"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Step = { title: string; code: string; body: string };

const expressSteps: Step[] = [
  {
    title: "Create the tracer",
    code: `import { devTrace } from "@devtrace/node-express";

const tracer = devTrace({
  apiKey: process.env.DEVTRACE_API_KEY!,
  serviceName: "orders-api",
});`,
    body: "One tracer per process. It owns the queue, the flush timer and the retry budget, so it is created once, not per request.",
  },
  {
    title: "Mount it before the routes",
    code: `const app = express();

app.use(tracer);
app.get("/orders/:id", handler);`,
    body: "Every request that reaches a handler from here on is timed. The event is written when the response closes, with the status the client actually received.",
  },
  {
    title: "Attach the error handler",
    code: `app.use(devTraceErrorHandler());`,
    body: "Mount it after the routes. An error that reaches error handling is attached to the event that produced it, stack and all.",
  },
  {
    title: "Drain on your own signal",
    code: `process.on("SIGTERM", async () => {
  await tracer.shutdown(5000);
  server.close();
});`,
    body: "Your handler, your deadline. Shutdown stops new events, clears the timer and sends what is queued. The SDK never installs a signal listener of its own.",
  },
];

const tabs = [
  { id: "express", label: "Express", available: true },
  { id: "laravel", label: "Laravel", available: false },
  { id: "aspnet", label: "ASP.NET", available: false },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function HowItWorks() {
  const [active, setActive] = useState<TabId>("express");

  return (
    <div>
      <div
        role="tablist"
        aria-label="Framework"
        className="inline-flex flex-wrap gap-1 rounded-full bg-muted p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            onClick={() => setActive(tab.id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors",
              active === tab.id
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            {!tab.available ? (
              <span
                className={cn(
                  "text-[11px] font-normal",
                  active === tab.id
                    ? "text-muted-foreground"
                    : "text-muted-foreground/70",
                )}
              >
                Soon
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tabs.map((tab) => {
          const selected = active === tab.id;
          return (
            <div
              key={tab.id}
              role="tabpanel"
              id={`panel-${tab.id}`}
              aria-labelledby={`tab-${tab.id}`}
              hidden={!selected}
            >
              {tab.available ? (
                <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
                  {expressSteps.map((step) => (
                    <div key={step.title} className="min-w-0">
                      <h3 className="text-[16px] font-medium">{step.title}</h3>
                      <pre className="mt-3 max-w-full overflow-x-auto rounded-2xl bg-muted p-4 font-mono text-[12.5px] leading-6 text-foreground">
                        <code>{step.code}</code>
                      </pre>
                      <p className="mt-3 text-[16px] leading-relaxed text-foreground/70">
                        {step.body}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-muted/60 px-6 py-10 sm:px-10 sm:py-14">
                  <p className="text-[18px] font-medium tracking-tight text-foreground">
                    {tab.label} SDK
                  </p>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                    This SDK is on the way. The same event shape, the same
                    dashboard, the same batching and shutdown guarantees.
                  </p>
                  <p className="mt-6 inline-flex items-center rounded-full bg-background px-3 py-1 text-[12px] font-medium text-muted-foreground">
                    Coming soon
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
