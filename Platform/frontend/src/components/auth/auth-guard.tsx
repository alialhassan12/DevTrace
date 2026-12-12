"use client";

import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/src/hooks/useAuth";

type AuthGuardProps = {
    /**
     * `protected` sends guests to the login screen.
     * `guest` keeps signed-in users out of the login/signup screens.
     */
    mode: "protected" | "guest";
    children: ReactNode;
};

/**
 * Route-level auth check. It waits for the session query before deciding, so a
 * guest never sees a protected screen (and a signed-in user never sees the
 * login form) for a frame.
 */
export function AuthGuard({ mode, children }: AuthGuardProps) {
    const { data: user, isPending } = useAuth();
    const authenticated = Boolean(user);

    if (isPending) {
        return <GuardPending />;
    }

    if (mode === "protected" && !authenticated) {
        redirect("/auth/login");
    }

    if (mode === "guest" && authenticated) {
        redirect("/console");
    }

    return <>{children}</>;
}

function GuardPending() {
    return (
        <div
            role="status"
            aria-live="polite"
            className="grid min-h-svh place-items-center bg-background"
        >
            <span
                aria-hidden="true"
                className="size-2.5 animate-pulse rounded-full bg-primary"
            />
            <span className="sr-only">Checking your session…</span>
        </div>
    );
}
