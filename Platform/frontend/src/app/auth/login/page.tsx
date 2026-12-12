import type { Metadata } from "next";
import { LoginScreen } from "@/src/screens/auth/loginScreen";

// The auth layout hides this screen for signed-in users, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
  title: "Sign in · DevTrace",
  description:
    "Open the DevTrace console: the live request feed, the batch behind it, and the event under every number.",
};

export default function LoginPage() {
  return <LoginScreen />;
}
