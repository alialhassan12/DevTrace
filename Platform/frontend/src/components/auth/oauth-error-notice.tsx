"use client";

import { useSearchParams } from "next/navigation";
import { AuthNotice } from "@/src/components/auth/auth-notice";
import { oauthErrorCopy } from "@/src/lib/oauth-error";

/**
 * The backend sends failed OAuth attempts back to the login screen with an
 * `oauth_error` query param, so surface that reason above the sign-in options.
 */
export function OAuthErrorNotice() {
  const searchParams = useSearchParams();
  const code = searchParams.get("oauth_error") || searchParams.get("error");

  if (!code) {
    return null;
  }

  const copy = oauthErrorCopy(code);

  return (
    <AuthNotice tone="error" title={copy.title} className="mb-5 mt-0">
      {copy.message}
    </AuthNotice>
  );
}
