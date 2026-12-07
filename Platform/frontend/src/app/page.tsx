import { CopyButton } from "../components/copy-button";
import { DashboardDemo } from "../components/dashboard-demo";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";

const specs = [
  { key: "Runtime", value: "Node 18+" },
  { key: "Framework", value: "Express 4 and 5" },
  { key: "Transport", value: "HTTP, batched" },
];

const steps = [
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
    title: "Attach what Express catches",
    code: `app.use(devTraceErrorHandler());`,
    body: "Mount it after the routes. An error that reaches Express error handling is attached to the event that produced it, stack and all.",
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

const capabilities = [
  {
    title: "One event for every request.",
    body: "Method, matched route, status, duration, request id, runtime and host. Written when the response closes, so the numbers are the ones the client received.",
  },
  {
    title: "The response leaves first.",
    body: "The event is queued on the finish and close events and sent over a separate connection. Your handler never waits for the collector.",
  },
  {
    title: "Fifty events, or five seconds.",
    body: "A full batch leaves immediately. The remainder waits for the timer, which means a quiet route still reports within five seconds.",
  },
  {
    title: "Retries with a limit.",
    body: "5xx and 429 answers are retried three times, with exponential backoff capped at 30 seconds. Any other 4xx is dropped on the first answer.",
  },
  {
    title: "A queue with a ceiling.",
    body: "1,000 events. If the collector stays down long enough to fill it, the oldest event is dropped and the newest is kept.",
  },
];

const limits = [
  { setting: "Batch size", value: "50 events", option: "batchSize" },
  { setting: "Flush interval", value: "5 seconds", option: "flushIntervalMs" },
  { setting: "Queue capacity", value: "1,000 events", option: "maxQueueSize" },
  { setting: "Retries per batch", value: "3 retries", option: "maxRetries" },
  { setting: "Longest retry wait", value: "30 seconds", option: null },
  { setting: "Request timeout", value: "5 seconds", option: "timeoutMs" },
  { setting: "Shutdown deadline", value: "5 seconds", option: "shutdown(ms)" },
  { setting: "Event schema", value: "version 1", option: null },
];

const questions = [
  {
    q: "Does it slow the request down?",
    a: "Recording takes microseconds and happens synchronously. Sending starts on a separate promise after the response has finished, so no POST sits between your handler and the client.",
  },
  {
    q: "What happens when ingestion is down?",
    a: "5xx and 429 answers are retried three times, then the batch is dropped. The queue holds 1,000 events and drops the oldest first, so memory has a ceiling instead of a leak.",
  },
  {
    q: "Why 50 events and 5 seconds?",
    a: "50 bounds the size of a single POST; 5 seconds bounds how stale an event can get. Both are options, accepted in the range of 1 to 1,000 events and 1 millisecond to 60 seconds.",
  },
  {
    q: "What is inside an event?",
    a: "Method, path, matched route, status, duration, request and response sizes, request id, outcome, SDK and host details, and the error if one reached Express. Schema version 1, shared by every DevTrace SDK.",
  },
  {
    q: "Does it capture bodies or headers?",
    a: "Not yet. Body, header, query and client IP are reserved fields in schema version 1. When they land they will be opt-in and redacted before they leave the process.",
  },
  {
    q: "How does it stop?",
    a: "Call tracer.shutdown(ms) from your own SIGTERM or SIGINT handler. It stops accepting events, clears the interval and sends whatever is queued before the deadline. There is no hidden process hook.",
  },
];

export default function Home() {
  return (
    <main id="top" className="flex flex-1 flex-col bg-background">
      <SiteHeader />

      <section id="console" className="shell pb-16 pt-10 md:pb-24 md:pt-16">
        <div className="frame">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-8">
              <h1 className="max-w-[18ch] text-[clamp(2.5rem,5.6vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] [text-wrap:balance]">
                Every request leaves a trace.
              </h1>
              <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-foreground/75 md:text-[18px]">
                DevTrace is Express middleware. It writes one structured event
                per request — method, route, status, duration — and sends them to
                your collector in batches, after the response has gone.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <a
                  href="#install"
                  className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-[14.5px] font-medium text-primary-foreground transition-[filter] hover:brightness-95"
                >
                  Install the SDK
                </a>
                <a
                  href="#how"
                  className="inline-flex h-11 items-center rounded-full px-4 text-[14.5px] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Read the setup
                </a>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-y-2 text-[13px] sm:grid-cols-3 sm:gap-x-8 lg:col-span-3 lg:col-start-10 lg:grid-cols-1 lg:justify-self-end lg:text-right">
              {specs.map((spec) => (
                <div
                  key={spec.key}
                  className="flex items-baseline justify-between gap-3 lg:justify-end"
                >
                  <dt className="text-muted-foreground">{spec.key}</dt>
                  <dd className="text-foreground">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rise mt-12 md:mt-16">
            <DashboardDemo />
            <p className="mt-3 text-[13px] leading-5 text-muted-foreground">
              Simulated traffic, real batching arithmetic: 50 events or five
              seconds, whichever lands first.
            </p>
          </div>
        </div>
      </section>

      <section id="how" className="shell py-20 md:py-28">
        <div className="frame">
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
            <h2 className="text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.02] tracking-tight lg:col-span-6">
              Mount it once, then forget it.
            </h2>
            <p className="max-w-md text-[16px] leading-relaxed text-foreground/75 lg:col-span-5 lg:col-start-8 lg:justify-self-end">
              Four pieces of wiring, in an order that matters. The middleware
              times the request, the error handler catches what escalates, and
              shutdown drains the queue before the process goes.
            </p>
          </div>

          <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
            {steps.map((step) => (
              <div key={step.title} className="rise min-w-0">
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
        </div>
      </section>

      <section id="what" className="bg-muted/50">
        <div className="shell py-20 md:py-28">
          <div className="frame">
            <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
              <h2 className="text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.02] tracking-tight lg:col-span-6">
                What it keeps.
              </h2>
              <p className="max-w-md text-[16px] leading-relaxed text-foreground/75 lg:col-span-5 lg:col-start-8 lg:justify-self-end">
                Five behaviours that hold when the collector is slow, the queue
                fills, or the process is asked to stop.
              </p>
            </div>

            <div className="mt-12 grid gap-x-14 gap-y-9 md:grid-cols-2">
              {capabilities.map((item) => (
                <div key={item.title} className="rise">
                  <h3 className="text-[19px] font-medium leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-foreground/70">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="limits" className="shell py-20 md:py-28">
        <div className="frame grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.02] tracking-tight">
              The defaults, in full.
            </h2>
            <p className="mt-4 max-w-sm text-[16px] leading-relaxed text-foreground/75">
              Every value below is an option on devTrace(), except the two that
              are fixed on purpose.
            </p>
          </div>

          <div className="rise min-w-0 lg:col-span-7">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="text-[12px] text-muted-foreground">
                  <th className="pb-1 font-normal">Setting</th>
                  <th className="pb-1 text-right font-normal">Default</th>
                  <th className="hidden pb-1 pl-6 font-normal sm:table-cell">
                    Option
                  </th>
                </tr>
              </thead>
              <tbody>
                {limits.map((row) => (
                  <tr key={row.setting} className="align-baseline">
                    <td className="py-3 pr-4 text-[15px]">{row.setting}</td>
                    <td className="nums py-3 text-right text-[15px]">
                      {row.value}
                    </td>
                    <td className="hidden py-3 pl-6 sm:table-cell">
                      {row.option ? (
                        <code className="font-mono text-[12.5px] text-muted-foreground">
                          {row.option}
                        </code>
                      ) : (
                        <span className="text-[12.5px] text-muted-foreground">
                          fixed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="questions" className="bg-muted/50">
        <div className="shell py-20 md:py-28">
          <div className="frame">
            <h2 className="max-w-2xl text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.02] tracking-tight">
              Before the first request.
            </h2>
            <div className="mt-10 grid gap-x-14 gap-y-8 md:grid-cols-2">
              {questions.map((item) => (
                <div key={item.q} className="rise">
                  <h3 className="text-[16px] font-medium leading-snug">
                    {item.q}
                  </h3>
                  <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-foreground/70">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="install" className="on-lime">
        <div className="shell py-20 md:py-28">
          <div className="frame grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
            <div className="lg:col-span-5">
              <h2 className="max-w-lg text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold leading-[0.98] tracking-tight">
                One line, then one import.
              </h2>
              <p className="mt-5 max-w-md text-[16px] leading-relaxed text-foreground/75">
                The package is not on npm yet, so point npm at the folder in the
                repo. Everything after that is ordinary Express.
              </p>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-foreground/70">
                Import the tracer, pass your key, and mount it before the routes.
                The endpoint defaults to your local collector.
              </p>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-3 rounded-2xl bg-primary px-4 py-3 text-background">
                <span aria-hidden="true" className="select-none text-[13px] opacity-45">
                  $
                </span>
                <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px]">
                  npm i ./SDKs/node-express
                </code>
                <CopyButton text="npm i ./SDKs/node-express" />
              </div>

              <pre className="mt-3 overflow-x-auto rounded-2xl bg-foreground/[0.07] p-4 font-mono text-[12px] leading-6 text-foreground sm:text-[12.5px]">
                <code>{`import { devTrace } from
  "@devtrace/node-express";

const tracer = devTrace({
  apiKey: process.env.DEVTRACE_API_KEY!,
  serviceName: "orders-api",
});

app.use(tracer);`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
