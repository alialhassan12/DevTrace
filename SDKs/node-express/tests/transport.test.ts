import http from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { describe, expect, it } from "vitest";
import { DEFAULT_ENDPOINT } from "../src/config/defaults.js";
import { devTrace } from "../src/index.js";
import type { DevTraceMiddleware } from "../src/types/options.js";

interface IngestOptions {
    status?: number;
    headers?: Record<string, string>;
    delayMs?: number;
}

interface Ingest {
    /** One entry per HTTP request the transport made. */
    posts: { count: number; at: number }[];
    /** URLs the transport sent to (must always be the hosted endpoint). */
    targets: string[];
    port: number;
    close: () => Promise<void>;
}

/** Stub ingestion endpoint that records the size of every batch it receives. */
const startIngest = async (
    respond: IngestOptions | ((attempt: number) => IngestOptions) = {}
): Promise<Ingest> => {
    const posts: Ingest["posts"] = [];
    const targets: string[] = [];

    const server = http.createServer((req, res) => {
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", async () => {
            const events = JSON.parse(body).events as unknown[];
            posts.push({ count: events.length, at: Date.now() });

            const config = typeof respond === "function" ? respond(posts.length) : respond;
            if (config.delayMs) {
                await new Promise((resolve) => setTimeout(resolve, config.delayMs));
            }
            res.writeHead(config.status ?? 200, config.headers ?? {}).end("{}");
        });
    });

    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as AddressInfo).port;

    // The SDK always posts to the hosted DEFAULT_ENDPOINT. Redirect that exact
    // URL to this test server so the transport can be exercised without
    // exposing an endpoint override in the public API.
    const nativeFetch = globalThis.fetch;
    globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url !== DEFAULT_ENDPOINT) {
            return Promise.reject(new Error(`Unexpected fetch URL: ${url}`));
        }
        targets.push(url);
        return nativeFetch(`http://127.0.0.1:${port}/ingest`, init);
    }) as typeof fetch;

    return {
        posts,
        targets,
        port,
        close: async () => {
            globalThis.fetch = nativeFetch;
            await new Promise<void>((resolve) => {
                server.closeAllConnections();
                server.close(() => resolve());
            });
        },
    };
};

/** Express app with the tracer mounted and a single fast route. */
const startApp = async (tracer: DevTraceMiddleware) => {
    const app = express();
    app.use(tracer);
    app.get("/x", (_req, res) => res.json({ ok: true }));

    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));

    return {
        port: (server.address() as AddressInfo).port,
        close: () =>
            new Promise<void>((resolve) => {
                server.closeAllConnections();
                server.close(() => resolve());
            }),
    };
};

const hit = (port: number): Promise<void> =>
    new Promise((resolve, reject) => {
        http.get({ port, path: "/x" }, (res) => {
            res.resume();
            res.on("end", () => resolve());
        }).on("error", reject);
    });

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("batching", () => {
    it("sends full batches, not one POST per request", async () => {
        const ingest = await startIngest({ delayMs: 5 }); // slow-ish, like a real backend
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 50,
            flushIntervalMs: 60_000, // keep the timer out of this test
            maxRetries: 0,
        });
        const app = await startApp(tracer);

        // 100 requests back to back, the same shape as a load test.
        for (let i = 0; i < 100; i++) await hit(app.port);

        await tracer.shutdown(3000);

        expect(ingest.posts.map((p) => p.count)).toEqual([50, 50]);
        expect(ingest.targets).toEqual([DEFAULT_ENDPOINT, DEFAULT_ENDPOINT]);

        await app.close();
        await ingest.close();
    });

    it("leaves a partial batch for the timer", async () => {
        const ingest = await startIngest();
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 50,
            flushIntervalMs: 200,
            maxRetries: 0,
        });
        const app = await startApp(tracer);

        for (let i = 0; i < 3; i++) await hit(app.port);

        // Under batchSize: the size trigger must not fire.
        expect(ingest.posts).toHaveLength(0);

        await wait(400);
        expect(ingest.posts.map((p) => p.count)).toEqual([3]);

        await tracer.shutdown(1000);
        await app.close();
        await ingest.close();
    });

    it("flushes everything on an explicit flush()", async () => {
        const ingest = await startIngest();
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 50,
            flushIntervalMs: 60_000,
            maxRetries: 0,
        });
        const app = await startApp(tracer);

        for (let i = 0; i < 3; i++) await hit(app.port);
        await tracer.flush();

        expect(ingest.posts.map((p) => p.count)).toEqual([3]);

        await tracer.shutdown(1000);
        await app.close();
        await ingest.close();
    });
});

describe("retry classification", () => {
    it("drops a 401 immediately, without retrying", async () => {
        const ingest = await startIngest({ status: 401 });
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 1,
            flushIntervalMs: 60_000,
            maxRetries: 3,
            retryBaseDelayMs: 10,
        });
        const app = await startApp(tracer);

        await hit(app.port);
        await tracer.shutdown(2000);

        expect(ingest.posts).toHaveLength(1);

        await app.close();
        await ingest.close();
    });

    it("retries a 5xx maxRetries times, then gives up", async () => {
        const ingest = await startIngest({ status: 500 });
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 1,
            flushIntervalMs: 60_000,
            maxRetries: 2,
            retryBaseDelayMs: 10,
        });
        const app = await startApp(tracer);

        await hit(app.port);
        // 1 first try + 2 retries = 3 attempts.
        await tracer.shutdown(3000);

        expect(ingest.posts).toHaveLength(3);

        await app.close();
        await ingest.close();
    });

    it("obeys Retry-After instead of exponential backoff", async () => {
        const ingest = await startIngest((attempt) =>
            attempt === 1
                ? { status: 429, headers: { "retry-after": "1" } }
                : { status: 200 }
        );
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 1,
            flushIntervalMs: 60_000,
            maxRetries: 1,
            retryBaseDelayMs: 10,
        });
        const app = await startApp(tracer);

        await hit(app.port);
        await tracer.shutdown(4000);

        expect(ingest.posts).toHaveLength(2);
        const gap = ingest.posts[1]!.at - ingest.posts[0]!.at;
        expect(gap).toBeGreaterThanOrEqual(950); // ~1s, not the 10ms base backoff

        await app.close();
        await ingest.close();
    });
});

describe("shutdown", () => {
    it("returns within the deadline when ingestion is down", async () => {
        const ingest = await startIngest({ delayMs: 10_000 }); // never answers in time
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 1,
            flushIntervalMs: 60_000,
            maxRetries: 5,
            retryBaseDelayMs: 10_000,
            timeoutMs: 10_000,
        });
        const app = await startApp(tracer);

        await hit(app.port);
        await wait(50);

        const started = Date.now();
        await tracer.shutdown(300);
        const elapsed = Date.now() - started;

        expect(elapsed).toBeGreaterThanOrEqual(250);
        expect(elapsed).toBeLessThan(2000);

        await app.close();
        await ingest.close();
    });

    it("ignores events enqueued after shutdown", async () => {
        const ingest = await startIngest();
        const tracer = devTrace({
            apiKey: "k",
            batchSize: 50,
            flushIntervalMs: 60_000,
            maxRetries: 0,
        });
        const app = await startApp(tracer);

        await hit(app.port);
        await tracer.shutdown(1000);

        await hit(app.port);
        await wait(100);

        expect(ingest.posts.map((p) => p.count)).toEqual([1]);

        await app.close();
        await ingest.close();
    });
});
