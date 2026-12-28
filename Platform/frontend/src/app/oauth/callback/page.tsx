import type { Metadata } from "next";
import { Suspense } from "react";
import {
  OAuthCallbackFallback,
  OAuthCallbackScreen,
} from "@/src/screens/auth/oauthCallbackScreen";

// The callback reads the token from the query string before verifying it, so
// the route waits for the request rather than being instant.
export const instant = false;

export const metadata: Metadata = {
  title: "Signing in · DevTrace",
  description:
    "Finishing your DevTrace sign-in and taking you to the console.",
};

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<OAuthCallbackFallback />}>
      <OAuthCallbackScreen />
    </Suspense>
  );
}
