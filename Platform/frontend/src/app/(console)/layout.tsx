import type { ReactNode } from "react";
import { AuthGuard } from "@/src/components/auth/auth-guard";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
    return <AuthGuard mode="protected">{children}</AuthGuard>;
}
