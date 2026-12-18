/** Matches the loaded Overview layout so the first paint doesn't jump. */
export function OverviewSkeleton() {
    return (
        <div aria-hidden="true" className="animate-pulse">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2.5">
                    <div className="h-8 w-52 max-w-full rounded-full bg-muted" />
                    <div className="h-3.5 w-72 max-w-full rounded-full bg-muted" />
                </div>
                <div className="h-10 w-56 rounded-full bg-muted" />
            </div>

            <div className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
                {[0, 1, 2, 3].map((tile) => (
                    <div key={tile} className="bg-card px-6 py-5">
                        <div className="h-7 w-20 max-w-full rounded-full bg-muted" />
                        <div className="mt-3 h-3 w-16 rounded-full bg-muted" />
                        <div className="mt-1.5 h-2.5 w-24 max-w-full rounded-full bg-muted" />
                    </div>
                ))}
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-12">
                <div className="rounded-2xl border border-border bg-card lg:col-span-5">
                    <div className="border-b border-border px-5 py-4">
                        <div className="h-3.5 w-28 rounded-full bg-muted" />
                    </div>
                    <div className="space-y-4 p-5">
                        {[0, 1, 2, 3, 4].map((row) => (
                            <div
                                key={row}
                                className="flex items-center justify-between gap-4"
                            >
                                <div className="h-3.5 w-32 max-w-full rounded-full bg-muted" />
                                <div className="h-3.5 w-14 shrink-0 rounded-full bg-muted" />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card lg:col-span-7">
                    <div className="border-b border-border px-5 py-4">
                        <div className="h-3.5 w-28 rounded-full bg-muted" />
                    </div>
                    <div className="space-y-4 p-5">
                        {[0, 1, 2, 3, 4].map((row) => (
                            <div key={row}>
                                <div className="h-3.5 w-48 max-w-full rounded-full bg-muted" />
                                <div className="mt-2 h-2.5 w-64 max-w-full rounded-full bg-muted" />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card lg:col-span-12">
                    <div className="border-b border-border px-5 py-4">
                        <div className="h-3.5 w-32 rounded-full bg-muted" />
                    </div>
                    <div className="space-y-4 p-5">
                        {[0, 1, 2, 3, 4, 5].map((row) => (
                            <div
                                key={row}
                                className="flex items-center justify-between gap-6"
                            >
                                <div className="h-3.5 w-24 shrink-0 rounded-full bg-muted" />
                                <div className="h-3.5 w-14 shrink-0 rounded-full bg-muted" />
                                <div className="h-3.5 flex-1 rounded-full bg-muted" />
                                <div className="h-3.5 w-14 shrink-0 rounded-full bg-muted" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
