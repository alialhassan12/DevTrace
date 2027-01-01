"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
    Activity,
    ArrowLeft,
    ChevronRight,
    Gauge,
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
import { useActiveEnvironment } from "@/src/hooks/useEnvironment";
import EnvironmentSelector from "./EnvironmentSelector";
import ProjectSelector from "./ProjectSelector";

type WorkspaceShellProps = {
    projectId: string;
    projectName?: string;
    projectSlug?: string;
    projectLoading?: boolean;
    children: ReactNode;
};

/**
 * The project workspace chrome: a shadcn sidebar that collapses to icons plus
 * a top bar with the breadcrumb and session controls. Overview, Requests,
 * Routes, Errors, Performance, and Settings are the workspace sections.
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
    projectLoading = false,
    children,
}: WorkspaceShellProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { isMobile, setOpenMobile } = useSidebar();
    const { data: user } = useAuth();
    const { mutate: logout, isPending } = useLogout();
    const { environment, environmentId } = useActiveEnvironment(projectId);
    const environmentQuery = environmentId
        ? `?environment_id=${encodeURIComponent(environmentId)}`
        : "";

    const closeMobileSidebar = () => {
        if (isMobile) setOpenMobile(false);
    };

    const signOut = () => {
        logout(undefined, {
            onSettled: () => router.replace("/auth/login"),
        });
    };

    const baseHref = `/console/${projectId}/workspace`;
    const settingsHref = `${baseHref}/settings${environmentQuery}`;
    const hasProject = Boolean(projectName || projectSlug);
    const monitorItems = [
        {
            title: "Overview",
            href: `${baseHref}/overview${environmentQuery}`,
            icon: LayoutDashboard,
        },
        {
            title: "Requests",
            href: `${baseHref}/requests${environmentQuery}`,
            icon: Activity,
        },
        {
            title: "Routes",
            href: `${baseHref}/routes${environmentQuery}`,
            icon: Route,
        },
        {
            title: "Errors",
            href: `${baseHref}/errors${environmentQuery}`,
            icon: TriangleAlert,
        },
        {
            title: "Performance",
            href: `${baseHref}/performance${environmentQuery}`,
            icon: Gauge,
        },
    ] as const;

    const isActive = (href: string) => {
        const target = href.split("?")[0];
        return pathname === target || pathname.startsWith(`${target}/`);
    };

    return (
        <>
            <Sidebar collapsible="icon" className="border-sidebar-border">
                <SidebarHeader className="gap-2 border-b border-sidebar-border px-2 pb-2.5 pt-3">
                    <div className="flex items-center gap-2.5 px-1.5 py-1 group-data-[collapsible=icon]:hidden">
                        <span
                            aria-hidden="true"
                            className="size-2.5 shrink-0 rounded-full bg-primary"
                        />
                        <span className="truncate">DevTrace</span>
                        <span className="ml-1 hidden rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground sm:inline">
                            console
                        </span>
                    </div>

                    {projectLoading ? (
                        <div aria-hidden="true">
                            <div className="hidden justify-center py-0.5 group-data-[collapsible=icon]:flex">
                                <div className="size-8 shrink-0 animate-pulse rounded-xl bg-muted" />
                            </div>
                            <div className="group-data-[collapsible=icon]:hidden">
                                <div className="flex items-center gap-2.5 px-2 py-2">
                                    <div className="size-10 shrink-0 animate-pulse rounded-xl bg-muted" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <div className="h-3 w-24 animate-pulse rounded-full bg-muted" />
                                        <div className="h-2.5 w-16 animate-pulse rounded-full bg-muted" />
                                    </div>
                                </div>
                                <div className="mt-0.5 flex items-center gap-2.5 px-2 py-1.5">
                                    <div className="size-5 shrink-0 animate-pulse rounded-md bg-muted" />
                                    <div className="h-2.5 w-20 animate-pulse rounded-full bg-muted" />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-0.5">
                                <ProjectSelector
                                    projectId={projectId}
                                    projectName={projectName}
                                    projectSlug={projectSlug}
                                    onNavigate={closeMobileSidebar}
                                />
                            </div>
                            <EnvironmentSelector
                                projectId={projectId}
                                environment={environment}
                                environmentId={environmentId}
                            />
                            {!hasProject ? (
                                <p className="px-2.5 pt-1 text-[11px] leading-snug text-muted-foreground group-data-[collapsible=icon]:hidden">
                                    Project details unavailable.
                                </p>
                            ) : null}
                        </>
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
                                                className="rounded-none"
                                                isActive={active}
                                                tooltip={item.title}
                                            >
                                                <Link
                                                    href={item.href}
                                                    onClick={closeMobileSidebar}
                                                    aria-current={active ? "page" : undefined}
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
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>

                    <SidebarGroup>
                        <SidebarGroupLabel>Project</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        className="rounded-none"
                                        isActive={isActive(settingsHref)}
                                        tooltip="Settings"
                                    >
                                        <Link
                                            href={settingsHref}
                                            onClick={closeMobileSidebar}
                                            aria-current={
                                                isActive(settingsHref)
                                                    ? "page"
                                                    : undefined
                                            }
                                        >
                                            <Settings
                                                strokeWidth={1.75}
                                                aria-hidden="true"
                                            />
                                            <span>Settings</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </SidebarContent>

                <SidebarFooter className="border-t border-sidebar-border">
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild tooltip="All projects" className="rounded-none">
                                <Link href="/console" onClick={closeMobileSidebar}>
                                    <ArrowLeft strokeWidth={1.75} aria-hidden="true" />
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
                    <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-border" />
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
                        <span className="truncate font-medium">{projectName ?? "Workspace"}</span>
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
                            <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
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
