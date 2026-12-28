"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { OAuthHandshake } from "@/src/components/auth/auth-panels";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { AuthSubmit } from "@/src/components/auth/auth-submit";
import { authKeys } from "@/src/hooks/useAuth";
import { apiMessage, apiStatus } from "@/src/lib/api-error";
import axiosInstance from "@/src/lib/axios";
import { oauthErrorCopy, type OAuthErrorCopy } from "@/src/lib/oauth-error";
import type { User } from "@/src/types/user";

type CallbackStatus = "authenticating" | "success" | "error";

type CallbackState =
  | { status: "authenticating" }
  | { status: "success"; email?: string }
  | ({ status: "error" } & OAuthErrorCopy);

const REDIRECT_DELAY_MS = 1000;

const switchLinkClass =
  "font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground";

const panel = {
  heading: "One quick check, then the console is yours.",
  blurb:
    "Your provider already confirmed who you are. DevTrace is verifying the session it handed back and opening your workspace.",
  points: [
    "Verified email, one account",
    "Session token checked before the console opens",
    "No password to remember or paste",
  ],
  visual: <OAuthHandshake />,
};

const copyByStatus: Record<
  CallbackStatus,
  { title: string; description: string }
> = {
  authenticating: {
    title: "Signing you in",
    description:
      "Checking the response from your provider and loading your DevTrace workspace.",
  },
  success: {
    title: "You're signed in",
    description: "Your session is ready. Taking you to the console now.",
  },
  error: {
    title: "Couldn't sign you in",
    description:
      "The sign-in didn't complete. Nothing was changed on your account.",
  },
};

function switchPromptFor(status: CallbackStatus) {
  if (status === "success") {
    return (
      <>
        Not taken there?{" "}
        <Link href="/console" className={switchLinkClass}>
          Open the console
        </Link>
      </>
    );
  }

  if (status === "error") {
    return (
      <>
        New to DevTrace?{" "}
        <Link href="/auth/signup" className={switchLinkClass}>
          Create an account
        </Link>
      </>
    );
  }

  return (
    <>
      Wrong account?{" "}
      <Link href="/auth/login" className={switchLinkClass}>
        Use a different sign-in
      </Link>
    </>
  );
}

function OAuthCallbackLayout({
  status,
  children,
}: {
  status: CallbackStatus;
  children: React.ReactNode;
}) {
  const copy = copyByStatus[status];

  return (
    <AuthShell
      title={copy.title}
      description={copy.description}
      panel={panel}
      switchPrompt={switchPromptFor(status)}
    >
      {children}
    </AuthShell>
  );
}

function AuthenticatingStatus() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="rounded-xl bg-muted px-4 py-4"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-background"
        >
          <span className="size-4 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground motion-reduce:animate-none" />
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-foreground">
            Verifying your sign-in
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-foreground/75">
            This only takes a moment. Keep this tab open while we confirm your
            session.
          </p>
        </div>
      </div>
    </div>
  );
}

function SuccessStatus({ email }: { email?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="rounded-xl bg-muted px-4 py-4"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-foreground">
            Session confirmed
          </p>
          {email ? (
            <p className="mt-1 break-words text-[13px] text-foreground/75">
              {email}
            </p>
          ) : null}
          <p className="mt-1 text-[13px] leading-relaxed text-foreground/75">
            Taking you to the console…
          </p>
        </div>
      </div>
    </div>
  );
}

function sessionErrorCopy(error: unknown): OAuthErrorCopy {
  const status = apiStatus(error);

  if (status === 401 || status === 403) {
    return {
      title: "Session couldn't be verified",
      message:
        "The sign-in token was rejected or has expired. Please start again from the sign-in page.",
    };
  }

  const serverMessage =
    status && status >= 400 && status < 500 ? apiMessage(error, "") : "";

  return {
    title: "Session couldn't be verified",
    message:
      serverMessage ||
      "We couldn't load your DevTrace profile. Check your connection and try again.",
  };
}

export function OAuthCallbackFallback() {
  return (
    <OAuthCallbackLayout status="authenticating">
      <AuthenticatingStatus />
    </OAuthCallbackLayout>
  );
}

export function OAuthCallbackScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const token = searchParams.get("token");
  const errorParam =
    searchParams.get("error") || searchParams.get("oauth_error");
  const errorCode = errorParam || (token ? null : "missing_token");

  const [state, setState] = useState<CallbackState>(() =>
    errorCode
      ? { status: "error", ...oauthErrorCopy(errorCode) }
      : { status: "authenticating" },
  );

  const handledRef = useRef(false);
  const mountedRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;

    if (!handledRef.current) {
      handledRef.current = true;

      if (token && !errorCode) {
        const verifySession = async () => {
          try {
            // Store the token before the request so the cached profile and
            // query client can never point at different sessions.
            localStorage.setItem("auth_token", token);

            const response = await axiosInstance.get("/auth/me", {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });

            const user = response.data?.user as User | undefined;

            if (!user) {
              throw new Error("missing_user");
            }

            if (!mountedRef.current) return;

            localStorage.setItem("user", JSON.stringify(user));
            queryClient.setQueryData(authKeys.user, user);

            setState({ status: "success", email: user.email });
            redirectTimerRef.current = setTimeout(() => {
              router.replace("/console");
            }, REDIRECT_DELAY_MS);
          } catch (error) {
            localStorage.removeItem("auth_token");
            localStorage.removeItem("user");
            queryClient.removeQueries({ queryKey: authKeys.all });

            if (!mountedRef.current) return;

            setState({ status: "error", ...sessionErrorCopy(error) });
          }
        };

        void verifySession();
      }
    }

    return () => {
      mountedRef.current = false;
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [errorCode, queryClient, router, token]);

  if (state.status === "error") {
    return (
      <OAuthCallbackLayout status="error">
        <AuthNotice tone="error" title={state.title}>
          {state.message}
        </AuthNotice>
        <AuthSubmit
          type="button"
          className="mt-5"
          onClick={() => router.replace("/auth/login")}
        >
          Back to sign in
        </AuthSubmit>
      </OAuthCallbackLayout>
    );
  }

  if (state.status === "success") {
    return (
      <OAuthCallbackLayout status="success">
        <SuccessStatus email={state.email} />
      </OAuthCallbackLayout>
    );
  }

  return (
    <OAuthCallbackLayout status="authenticating">
      <AuthenticatingStatus />
    </OAuthCallbackLayout>
  );
}
