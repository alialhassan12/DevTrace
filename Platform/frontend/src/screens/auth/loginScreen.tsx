"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { LoginFeed } from "@/src/components/auth/auth-panels";
import { AuthSubmit } from "@/src/components/auth/auth-submit";
import { FormField } from "@/src/components/auth/form-field";
import { OAuthErrorNotice } from "@/src/components/auth/oauth-error-notice";
import { SocialAuthButtons } from "@/src/components/auth/social-auth-buttons";
import { loginSchema, type LoginFormData } from "@/src/schemas/auth/loginSchema";
import { useLogin } from "@/src/hooks/useAuth";
import { useRouter } from "next/navigation";

export function LoginScreen() {
    const router = useRouter();
    const [formError, setFormError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });
    const { mutateAsync: login, isPending } = useLogin();
    const invalidCredentials =
        formError !== null && formError.toLowerCase().includes("invalid credentials");

    const onSubmit = async (data: LoginFormData) => {
        setFormError(null);
        try {
            const user = await login(data);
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
                blurb: "Sign in to watch traffic arrive: one row per request, the batch that carried it, and the event under the number.",
                points: [
                    "Live feed, newest first, pausable",
                    "Route, status and duration on every row",
                    "The error attached to the request that failed",
                ],
                visual: <LoginFeed />,
            }}
        >
            <Suspense fallback={null}>
                <OAuthErrorNotice />
            </Suspense>

            <SocialAuthButtons />

            <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                onChange={() => setFormError(null)}
                className="mt-5 space-y-5"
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

                <AuthSubmit disabled={isPending}>Sign in</AuthSubmit>

                {formError ? (
                    <AuthNotice
                        tone="error"
                        title={
                            invalidCredentials
                                ? "Invalid email or password"
                                : "Sign-in failed"
                        }
                    >
                        {invalidCredentials
                            ? "The email and password don't match an account. Check them and try again."
                            : formError}
                    </AuthNotice>
                ) : null}
            </form>
        </AuthShell>
    );
}
