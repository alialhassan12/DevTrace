"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
    Activity,
    ArrowLeft,
    ChevronRight,
    LayoutDashboard,
    LogOut,
    Route,
    Settings,
    TriangleAlert,
} from "lucide-react";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/src/components/theme-toggle";
import { useAuth, useLogout } from "@/src/hooks/useAuth";

const UPCOMING_ITEMS = [
    { title: "Requests", icon: Activity },
    { title: "Routes", icon: Route },
    { title: "Errors", icon: TriangleAlert },
] as const;

type WorkspaceShellProps = {
    projectId: string;
    projectName?: string;
    projectSlug?: string;
    environment?: string | null;
    children: ReactNode;
};

/**
 * The project workspace chrome: a shadcn sidebar that collapses to icons plus
 * a top bar with the breadcrumb and session controls. Only Overview exists so
 * far; the other destinations are rendered disabled with a "Soon" pill.
 */
export function WorkspaceShell({
    projectId,
    projectName,
    projectSlug,
    environment,
    children,
}: WorkspaceShellProps) {
    const router = useRouter();
    const { data: user } = useAuth();
    const { mutate: logout, isPending } = useLogout();

    const signOut = () => {
        logout(undefined, {
            onSettled: () => router.replace("/auth/login"),
        });
    };

    const overviewHref = `/console/${projectId}/workspace/overview`;
    const hasProject = Boolean(projectName || projectSlug);

    return (
        <SidebarProvider>
            <Sidebar collapsible="icon" className="border-sidebar-border">
                <SidebarHeader className="gap-1.5 border-b border-sidebar-border">
                    <Link
                        href="/console"
                        className="flex items-center gap-2.5 rounded-xl px-1 py-1 transition-colors hover:bg-sidebar-accent group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-0"
                    >
                        <span
                            aria-hidden="true"
                            className="grid size-8 shrink-0 place-items-center rounded-xl bg-foreground"
                        >
                            <span className="size-2 rounded-full bg-primary" />
                        </span>
                        <span className="min-w-0 group-data-[collapsible=icon]:hidden">
                            <span className="block truncate text-[13.5px] font-semibold leading-tight tracking-tight">
                                DevTrace
                            </span>
                            <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                                Console
                            </span>
                        </span>
                    </Link>

                    {hasProject ? (
                        <div className="rounded-xl border border-sidebar-border bg-background/70 px-3 py-2.5 group-data-[collapsible=icon]:hidden">
                            <p className="text-[10.5px] font-medium text-muted-foreground">
                                Project
                            </p>
                            <p className="mt-1 truncate text-[13px] font-medium">
                                {projectName ?? "Workspace"}
                            </p>
                            {projectSlug ? (
                                <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">
                                    /{projectSlug}
                                </p>
                            ) : null}
                            {environment ? (
                                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-primary"
                                    />
                                    {environment}
                                </span>
                            ) : null}
                        </div>
                    ) : (
                        <div
                            aria-hidden="true"
                            className="space-y-1.5 rounded-xl border border-sidebar-border px-3 py-3 group-data-[collapsible=icon]:hidden"
                        >
                            <div className="h-2 w-10 animate-pulse rounded-full bg-muted" />
                            <div className="h-3 w-28 animate-pulse rounded-full bg-muted" />
                            <div className="h-2.5 w-16 animate-pulse rounded-full bg-muted" />
                        </div>
                    )}
                </SidebarHeader>

                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupLabel>Monitor</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive
                                        tooltip="Overview"
                                    >
                                        <Link href={overviewHref}>
                                            <LayoutDashboard
                                                strokeWidth={1.75}
                                                aria-hidden="true"
                                            />
                                            <span>Overview</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>

                                {UPCOMING_ITEMS.map((item) => (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            type="button"
                                            disabled
                                            tooltip={`${item.title} — coming soon`}
                                            aria-label={`${item.title} — coming soon`}
                                        >
                                            <item.icon
                                                strokeWidth={1.75}
                                                aria-hidden="true"
                                            />
                                            <span>{item.title}</span>
                                            <span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground group-data-[collapsible=icon]:hidden">
                                                Soon
                                            </span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>

                    <SidebarGroup>
                        <SidebarGroupLabel>Project</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        type="button"
                                        disabled
                                        tooltip="Settings — coming soon"
                                        aria-label="Settings — coming soon"
                                    >
                                        <Settings
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                        />
                                        <span>Settings</span>
                                        <span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground group-data-[collapsible=icon]:hidden">
                                            Soon
                                        </span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </SidebarContent>

                <SidebarFooter className="border-t border-sidebar-border">
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild tooltip="All projects">
                                <Link href="/console">
                                    <ArrowLeft
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                    />
                                    <span>All projects</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarFooter>

                <SidebarRail />
            </Sidebar>

            <SidebarInset className="min-w-0">
                <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b border-border/70 bg-background/85 px-4 backdrop-blur sm:px-6">
                    <SidebarTrigger className="-ml-1 text-muted-foreground hover:bg-muted hover:text-foreground" />
                    <span
                        aria-hidden="true"
                        className="mx-1 h-4 w-px shrink-0 bg-border"
                    />
                    <nav
                        aria-label="Breadcrumb"
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]"
                    >
                        <Link
                            href="/console"
                            className="hidden shrink-0 text-muted-foreground transition-colors hover:text-foreground sm:inline"
                        >
                            Projects
                        </Link>
                        <ChevronRight
                            className="hidden size-3.5 shrink-0 text-muted-foreground/50 sm:block"
                            aria-hidden="true"
                        />
                        <span className="truncate font-medium">
                            {projectName ?? "Workspace"}
                        </span>
                    </nav>

                    <div className="flex shrink-0 items-center gap-1.5">
                        {user ? (
                            <span className="mr-1 hidden max-w-[12rem] truncate text-[13px] text-muted-foreground lg:inline">
                                {user.name}
                            </span>
                        ) : null}

                        <ThemeToggle />

                        <button
                            type="button"
                            onClick={signOut}
                            disabled={isPending}
                            aria-label="Sign out"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
                        >
                            <LogOut
                                className="size-4"
                                strokeWidth={1.75}
                                aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                                {isPending ? "Signing out…" : "Sign out"}
                            </span>
                        </button>
                    </div>
                </header>

                {children}
            </SidebarInset>
        </SidebarProvider>
    );
}
