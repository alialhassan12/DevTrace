import Image from "next/image";
import githubIcon from "@/src/assets/github_icon.png";
import googleIcon from "@/src/assets/google_icon.png";
import { useOAuthRedirect } from "@/src/hooks/useAuth";

const socialButtonClass =
    "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-border bg-card px-5 text-[15px] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,18,0.04)] transition-[background-color,border-color,box-shadow] hover:border-foreground/20 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:bg-muted dark:shadow-none";

/**
 * The OAuth entry points shared by sign in and sign up. Presentation only:
 * the buttons are not wired to a provider yet.
 */
export function SocialAuthButtons() {
    const { mutateAsync: redirect, isPending: isRedirecting } = useOAuthRedirect();

    const handleOAuthRedirect = async (provider: string) => {
        try {
            await redirect(provider);
        } catch (error) {
            // TODO:show error toast
        }
    };

    return (
        <div>
            <div className="grid gap-2.5">
                <button
                    type="button"
                    className={socialButtonClass}
                    onClick={() => handleOAuthRedirect("google")}
                >
                    {isRedirecting ? (
                        <>Loading...</>
                    ) : (
                        <>
                            <Image
                                src={googleIcon}
                                alt=""
                                aria-hidden="true"
                                width={18}
                                height={18}
                                className="size-[18px] shrink-0"
                            />
                            Continue with Google
                        </>
                    )}
                </button>

                <button
                    type="button"
                    className={socialButtonClass}
                    onClick={() => handleOAuthRedirect("github")}
                >
                    {isRedirecting ? (
                        <>Loading...</>
                    ) : (
                        <>
                            <Image
                                src={githubIcon}
                                alt=""
                                aria-hidden="true"
                                width={20}
                                height={20}
                                className="size-5 shrink-0 dark:invert"
                            />
                            Continue with GitHub
                        </>
                    )}
                </button>
            </div>

            <div className="mt-5 flex items-center gap-3">
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
                <span className="text-[12px] font-medium text-muted-foreground">
                    or continue with email
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
            </div>
        </div>
    );
}
