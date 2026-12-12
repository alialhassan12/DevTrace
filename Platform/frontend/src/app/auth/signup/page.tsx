import type { Metadata } from "next";
import { RegisterScreen } from "@/src/screens/auth/registerScreen";

// The auth layout hides this screen for signed-in users, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
  title: "Create account · DevTrace",
  description:
    "Create a DevTrace account, install the SDK, and watch the first request show up in the console.",
};

export default function SignupPage() {
  return <RegisterScreen />;
}
