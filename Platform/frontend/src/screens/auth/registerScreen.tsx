"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "@/lib/utils";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { SignupEvent } from "@/src/components/auth/auth-panels";
import { AuthSubmit } from "@/src/components/auth/auth-submit";
import { FormField } from "@/src/components/auth/form-field";
import { SocialAuthButtons } from "@/src/components/auth/social-auth-buttons";
import {
    passwordChecks,
    registerSchema,
    type RegisterFormData,
} from "@/src/schemas/auth/registerSchema";
import { useRegister } from "@/src/hooks/useAuth";

export function RegisterScreen() {
    const router = useRouter();

    const [formError, setFormError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: { name: "", email: "", password: "" },
    });

    const password = useWatch({ control, name: "password" }) ?? "";
    const checks = passwordChecks(password);

    const { mutateAsync: registerAsync, isPending } = useRegister();
    const emailTaken =
        formError !== null &&
        /already (been )?taken|already registered|already exists?/i.test(formError);

    const onSubmit = async (data: RegisterFormData) => {
        setFormError(null);
        try {
            const user = await registerAsync(data);
            if (user) {
                router.replace("/console");
            }
        } catch (error) {
            setFormError(
                typeof error === "string"
                    ? error
                    : "Something went wrong.",
            );
        }
    };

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
                blurb: "Create the account, install the SDK, and the feed starts the moment your app handles its first request.",
                points: [
                    "One structured event per request",
                    "Batched after the response, never in front of it",
                    "Shutdown stays in your handler, with your deadline",
                ],
                visual: <SignupEvent />,
            }}
        >
            <SocialAuthButtons />

            <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                onChange={() => setFormError(null)}
                className="mt-5 space-y-5"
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
                                    <span className="sr-only">{check.met ? "met" : "not met"}</span>
                                </li>
                            ))}
                        </ul>
                    }
                    {...register("password")}
                />

                <AuthSubmit disabled={isPending}>Create account</AuthSubmit>

                {formError ? (
                    <AuthNotice
                        tone="error"
                        title={
                            emailTaken
                                ? "That email is already registered"
                                : "Account not created"
                        }
                    >
                        {emailTaken
                            ? "Sign in instead, or use a different email address."
                            : formError}
                    </AuthNotice>
                ) : null}
            </form>
        </AuthShell>
    );
}
