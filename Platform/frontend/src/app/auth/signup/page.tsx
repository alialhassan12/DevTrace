import type { Metadata } from "next";
import { RegisterScreen } from "@/src/screens/auth/registerScreen";

export const metadata: Metadata = {
  title: "Create account · DevTrace",
  description:
    "Create a DevTrace account, install the SDK, and watch the first request show up in the console.",
};

export default function SignupPage() {
  return <RegisterScreen />;
}
