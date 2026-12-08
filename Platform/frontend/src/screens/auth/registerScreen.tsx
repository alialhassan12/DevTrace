"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "@/lib/utils";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { SignupEvent } from "@/src/components/auth/auth-panels";
import { AuthSubmit } from "@/src/components/auth/auth-submit";
import { FormField } from "@/src/components/auth/form-field";
import {
  passwordChecks,
  registerSchema,
  type RegisterValues,
} from "@/src/schemas/auth/registerSchema";

export function RegisterScreen() {
  const [checked, setChecked] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const password = useWatch({ control, name: "password" }) ?? "";
  const checks = passwordChecks(password);

  return (
    <AuthShell
      title="Create your account"
      description="One account, one console. Nothing to install until this form is done."
      switchPrompt={
        <>
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground"
          >
            Sign in
          </Link>
        </>
      }
      panel={{
        heading: "One install, then the console fills.",
        blurb:
          "Create the account, install the SDK, and the feed starts the moment your app handles its first request.",
        points: [
          "One structured event per request",
          "Batched after the response, never in front of it",
          "Shutdown stays in your handler, with your deadline",
        ],
        visual: <SignupEvent />,
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit(() => setChecked(true))}
        onChange={() => setChecked(false)}
        className="space-y-5"
      >
        <FormField
          label="Name"
          autoComplete="name"
          placeholder="Your name"
          error={errors.name?.message}
          {...register("name")}
        />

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
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password?.message}
          hint={
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
              {checks.map((check) => (
                <li
                  key={check.label}
                  className={cn(
                    "inline-flex items-center gap-1.5 transition-colors",
                    check.met ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1 rounded-full",
                      check.met ? "bg-foreground" : "bg-muted-foreground/40",
                    )}
                  />
                  <span>{check.label}</span>
                  <span className="sr-only">
                    {check.met ? "met" : "not met"}
                  </span>
                </li>
              ))}
            </ul>
          }
          {...register("password")}
        />

        <AuthSubmit disabled={isSubmitting}>Create account</AuthSubmit>

        {checked ? (
          <AuthNotice title="Accounts are not saved yet.">
            The fields are valid, but there is no endpoint behind them. Add{" "}
            <code className="rounded bg-background px-1 py-0.5 font-mono text-[12.5px]">
              POST /v1/auth/register
            </code>{" "}
            to the API to create the user, then send it to sign in.
          </AuthNotice>
        ) : null}
      </form>
    </AuthShell>
  );
}
