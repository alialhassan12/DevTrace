export type OAuthErrorCopy = {
  title: string;
  message: string;
};

const copyByCode: Record<string, OAuthErrorCopy> = {
  access_denied: {
    title: "Sign-in was cancelled",
    message:
      "The provider didn't share your account. Try again whenever you're ready.",
  },
  email_not_verified: {
    title: "Email not verified",
    message:
      "Your provider account needs a verified email address before it can sign in to DevTrace.",
  },
  account_conflict: {
    title: "That provider is already linked",
    message:
      "This email is linked to a different sign-in method. Use the provider you originally signed up with, or sign in with your password.",
  },
  authentication_failed: {
    title: "Provider sign-in failed",
    message:
      "We couldn't finish signing in with your provider. Try again, or use your email and password.",
  },
  missing_token: {
    title: "Sign-in link incomplete",
    message:
      "This callback didn't include a sign-in token. Start again from the sign-in page.",
  },
};

const fallbackCopy: OAuthErrorCopy = {
  title: "Sign-in couldn't be completed",
  message:
    "Your provider didn't complete the sign-in. Return to the sign-in page and try again.",
};

/** Friendly copy for the error codes the OAuth flow can send back. */
export function oauthErrorCopy(code: string | null | undefined): OAuthErrorCopy {
  if (code && Object.hasOwn(copyByCode, code)) {
    return copyByCode[code];
  }

  return fallbackCopy;
}
