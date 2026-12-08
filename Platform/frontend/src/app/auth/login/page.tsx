import type { Metadata } from "next";
import { LoginScreen } from "@/src/screens/auth/loginScreen";

export const metadata: Metadata = {
  title: "Sign in · DevTrace",
  description:
    "Open the DevTrace console: the live request feed, the batch behind it, and the event under every number.",
};

export default function LoginPage() {
  return <LoginScreen />;
}
