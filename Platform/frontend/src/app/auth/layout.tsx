"use client";

import { useAuth } from "@/src/hooks/useAuth";
import { redirect } from "next/navigation";
import { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
    const { data: user, isError } = useAuth();

    if (!isError && user) {
        return redirect("/");
    }

    return children;
}
