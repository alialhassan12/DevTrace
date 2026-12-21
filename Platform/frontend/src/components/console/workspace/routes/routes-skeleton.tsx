/** Matches the loaded Routes layout so the first paint doesn't jump. */
export function RoutesSkeleton() {
    return (
        <div aria-hidden="true" className="mt-6 animate-pulse">
            <div className="rounded-2xl border border-border bg-card p-3 sm:p-4">
                <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-[minmax(0,1fr)_8.75rem_11rem_5.5rem]">
                    <div className="col-span-2 h-10 rounded-full bg-muted xl:col-span-1" />
                    <div className="h-10 rounded-full bg-muted" />
                    <div className="h-10 rounded-full bg-muted" />
                    <div className="col-span-2 h-10 rounded-full bg-muted xl:col-span-1" />
                </div>
                <div className="mt-3 px-1">
                    <div className="h-3 w-48 max-w-full rounded-full bg-muted" />
                </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
                <div className="hidden border-b border-border bg-muted/30 px-5 py-3 md:flex md:items-center md:gap-4">
                    <div className="h-3 w-14 rounded-full bg-muted" />
                    <div className="h-3 flex-1 rounded-full bg-muted" />
                    <div className="h-3 w-16 rounded-full bg-muted" />
                    <div className="h-3 w-12 rounded-full bg-muted" />
                    <div className="h-3 w-16 rounded-full bg-muted" />
                    <div className="h-3 w-16 rounded-full bg-muted" />
                </div>
                <div className="divide-y divide-border">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
                        <div
                            key={row}
                            className="flex items-center gap-4 px-4 py-4 sm:px-5"
                        >
                            <div className="h-6 w-14 shrink-0 rounded-md bg-muted" />
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="h-3.5 w-2/3 rounded-full bg-muted" />
                                <div className="h-2.5 w-24 rounded-full bg-muted md:hidden" />
                            </div>
                            <div className="h-3 w-10 shrink-0 rounded-full bg-muted" />
                            <div className="hidden h-3 w-12 shrink-0 rounded-full bg-muted sm:block" />
                            <div className="hidden h-3 w-16 shrink-0 rounded-full bg-muted md:block" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
