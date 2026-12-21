"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
    useSidebar,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/src/components/theme-toggle";
import { useAuth, useLogout } from "@/src/hooks/useAuth";

const UPCOMING_ITEMS = [{ title: "Errors", icon: TriangleAlert }] as const;

type WorkspaceShellProps = {
    projectId: string;
    projectName?: string;
    projectSlug?: string;
    environment?: string | null;
    projectLoading?: boolean;
    children: ReactNode;
};

/**
 * The project workspace chrome: a shadcn sidebar that collapses to icons plus
 * a top bar with the breadcrumb and session controls. Overview, Requests, and
 * Routes are live; the remaining destinations are disabled with a "Soon" pill.
 */
export function WorkspaceShell(props: WorkspaceShellProps) {
    return (
        <SidebarProvider>
            <WorkspaceShellFrame {...props} />
        </SidebarProvider>
    );
}

function WorkspaceShellFrame({
    projectId,
    projectName,
    projectSlug,
    environment,
    projectLoading = false,
    children,
}: WorkspaceShellProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { isMobile, setOpenMobile } = useSidebar();
    const { data: user } = useAuth();
    const { mutate: logout, isPending } = useLogout();

    const closeMobileSidebar = () => {
        if (isMobile) setOpenMobile(false);
    };

    const signOut = () => {
        logout(undefined, {
            onSettled: () => router.replace("/auth/login"),
        });
    };

    const baseHref = `/console/${projectId}/workspace`;
    const hasProject = Boolean(projectName || projectSlug);
    const monitorItems = [
        {
            title: "Overview",
            href: `${baseHref}/overview`,
            icon: LayoutDashboard,
        },
        {
            title: "Requests",
            href: `${baseHref}/requests`,
            icon: Activity,
        },
        {
            title: "Routes",
            href: `${baseHref}/routes`,
            icon: Route,
        },
    ] as const;

    const isActive = (href: string) =>
        pathname === href || pathname.startsWith(`${href}/`);

    return (
        <>
            <Sidebar collapsible="icon" className="border-sidebar-border">
                <SidebarHeader className="gap-1.5 border-b border-sidebar-border">
                    <Link
                        href="/console"
                        onClick={closeMobileSidebar}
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

                    {projectLoading ? (
                        <div
                            aria-hidden="true"
                            className="space-y-1.5 rounded-xl border border-sidebar-border px-3 py-3 group-data-[collapsible=icon]:hidden"
                        >
                            <div className="h-2 w-10 animate-pulse rounded-full bg-muted" />
                            <div className="h-3 w-28 animate-pulse rounded-full bg-muted" />
                            <div className="h-2.5 w-16 animate-pulse rounded-full bg-muted" />
                        </div>
                    ) : (
                        <div className="rounded-xl border border-sidebar-border bg-background/70 px-3 py-2.5 group-data-[collapsible=icon]:hidden">
                            <p className="text-[10.5px] font-medium text-muted-foreground">
                                Project
                            </p>
                            <p className="mt-1 truncate text-[13px] font-medium">
                                {projectName ?? "Workspace"}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">
                                {projectSlug
                                    ? `/${projectSlug}`
                                    : hasProject
                                      ? "—"
                                      : `${projectId.slice(0, 8)}…`}
                            </p>
                            {environment ? (
                                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-primary"
                                    />
                                    {environment}
                                </span>
                            ) : null}
                            {!hasProject ? (
                                <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                                    Project details unavailable.
                                </p>
                            ) : null}
                        </div>
                    )}
                </SidebarHeader>

                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupLabel>Monitor</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {monitorItems.map((item) => {
                                    const active = isActive(item.href);

                                    return (
                                        <SidebarMenuItem key={item.title}>
                                            <SidebarMenuButton
                                                asChild
                                                isActive={active}
                                                tooltip={item.title}
                                            >
                                                <Link
                                                    href={item.href}
                                                    onClick={
                                                        closeMobileSidebar
                                                    }
                                                    aria-current={
                                                        active
                                                            ? "page"
                                                            : undefined
                                                    }
                                                >
                                                    <item.icon
                                                        strokeWidth={1.75}
                                                        aria-hidden="true"
                                                    />
                                                    <span>{item.title}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    );
                                })}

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
                                <Link
                                    href="/console"
                                    onClick={closeMobileSidebar}
                                >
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
        </>
    );
}
