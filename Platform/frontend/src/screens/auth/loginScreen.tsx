"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { LoginFeed } from "@/src/components/auth/auth-panels";
import { AuthSubmit } from "@/src/components/auth/auth-submit";
import { FormField } from "@/src/components/auth/form-field";
import { loginSchema, type LoginValues } from "@/src/schemas/auth/loginSchema";

export function LoginScreen() {
  const [checked, setChecked] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  return (
    <AuthShell
      title="Sign in to DevTrace"
      description="The console and the live request feed sit behind this form."
      switchPrompt={
        <>
          New here?{" "}
          <Link
            href="/auth/signup"
            className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground"
          >
            Create an account
          </Link>
        </>
      }
      panel={{
        heading: "The console is where the requests land.",
        blurb:
          "Sign in to watch traffic arrive: one row per request, the batch that carried it, and the event under the number.",
        points: [
          "Live feed, newest first, pausable",
          "Route, status and duration on every row",
          "The error attached to the request that failed",
        ],
        visual: <LoginFeed />,
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit(() => setChecked(true))}
        onChange={() => setChecked(false)}
        className="space-y-5"
      >
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password?.message}
          {...register("password")}
        />

        <AuthSubmit disabled={isSubmitting}>Sign in</AuthSubmit>

        {checked ? (
          <AuthNotice title="Sign-in is not connected yet.">
            The form is valid, but there is no endpoint behind it. Add{" "}
            <code className="rounded bg-background px-1 py-0.5 font-mono text-[12.5px]">
              POST /v1/auth/login
            </code>{" "}
            to the API to open a session.
          </AuthNotice>
        ) : null}
      </form>
    </AuthShell>
  );
}
