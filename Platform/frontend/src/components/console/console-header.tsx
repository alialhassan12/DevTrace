"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { ThemeToggle } from "../theme-toggle";
import { useAuth, useLogout } from "@/src/hooks/useAuth";

/** The top bar of the console: identity on the left, session controls right. */
export function ConsoleHeader() {
    const router = useRouter();
    const { data: user } = useAuth();
    const { mutate: logout, isPending } = useLogout();

    const signOut = () => {
        logout(undefined, {
            onSettled: () => router.replace("/auth/login"),
        });
    };

    return (
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
            <div className="shell">
                <div className="frame flex h-16 items-center justify-between gap-4">
                    <Link
                        href="/console"
                        className="flex min-w-0 items-center gap-2 text-[16px] font-semibold tracking-tight"
                    >
                        <span
                            aria-hidden="true"
                            className="size-2.5 shrink-0 rounded-full bg-primary"
                        />
                        <span className="truncate">DevTrace</span>
                        <span className="ml-1 hidden rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground sm:inline">
                            console
                        </span>
                    </Link>

                    <div className="flex shrink-0 items-center gap-1.5">
                        {user ? (
                            <span className="mr-1 hidden max-w-[14rem] truncate text-[13px] text-muted-foreground sm:inline">
                                {user.name}
                            </span>
                        ) : null}

                        <ThemeToggle />

                        <button
                            type="button"
                            onClick={signOut}
                            disabled={isPending}
                            aria-label="Sign out"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
                        >
                            <LogOut
                                className="size-4"
                                strokeWidth={1.75}
                                aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                                {isPending ? "Signing out…" : "Sign out"}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}
