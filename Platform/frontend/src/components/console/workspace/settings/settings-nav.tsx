"use client";

import { KeyRound, Layers, Settings, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export type SettingsSectionId =
    | "general"
    | "environments"
    | "api-key"
    | "danger-zone";

const ITEMS: ReadonlyArray<{
    id: SettingsSectionId;
    label: string;
    icon: typeof Settings;
}> = [
    { id: "general", label: "General", icon: Settings },
    { id: "environments", label: "Environments", icon: Layers },
    { id: "api-key", label: "API key", icon: KeyRound },
    { id: "danger-zone", label: "Danger zone", icon: TriangleAlert },
];

export function SettingsNav({
    active,
    onChange,
}: {
    active: SettingsSectionId;
    onChange: (section: SettingsSectionId) => void;
}) {
    return (
        <nav aria-label="Settings sections" className="lg:sticky lg:top-24">
            <div className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 lg:flex-col">
                {ITEMS.map((item) => {
                    const isActive = active === item.id;
                    const isDanger = item.id === "danger-zone";

                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onChange(item.id)}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                                "inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                                isDanger
                                    ? isActive
                                        ? "bg-destructive/10 text-destructive"
                                        : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    : isActive
                                      ? "bg-muted text-foreground"
                                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                            )}
                        >
                            <item.icon
                                className="size-4 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                            />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
