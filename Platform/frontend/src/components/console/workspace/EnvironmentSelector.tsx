"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Code2, Globe2 } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
} from "@/components/ui/select";
import type { Environment } from "@/src/types/environment";
import { parseEnvironment } from "@/src/types/environment";
import { cn } from "@/lib/utils";

const ITEMS: ReadonlyArray<{
    label: string;
    description: string;
    value: Environment;
}> = [
    {
        label: "Development",
        description: "Local and staging traffic",
        value: "development",
    },
    {
        label: "Production",
        description: "Live customer traffic",
        value: "production",
    },
];

export default function EnvironmentSelector({
    environment,
}: {
    environment: string;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const value: Environment = parseEnvironment(environment);

    const active = ITEMS.find((item) => item.value === value) ?? ITEMS[0];

    const handleValueChange = (next: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("environment", next);

        const hash = window.location.hash;
        router.replace(`${pathname}?${params.toString()}${hash}`, {
            scroll: false,
        });
    };

    return (
        <Select value={value} onValueChange={handleValueChange}>
            <SelectTrigger
                aria-label="Environment"
                title={`Environment: ${active.label}`}
                className="h-auto w-full min-w-0 gap-2 rounded-none border-transparent bg-transparent py-1.5 text-left shadow-none hover:bg-sidebar-accent focus-visible:ring-3 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:py-0 group-data-[collapsible=icon]:[&>svg:last-child]:hidden"
            >
                <span
                    aria-hidden="true"
                    className="relative hidden size-8 shrink-0 place-items-center group-data-[collapsible=icon]:grid"
                >
                    {value === "production" ? (
                        <Globe2 className="size-4" strokeWidth={1.9} />
                    ) : (
                        <Code2
                            className="size-4 text-muted-foreground"
                            strokeWidth={1.9}
                        />
                    )}
                    <span
                        className={cn(
                            "absolute right-0.5 top-0.5 size-1.5 rounded-full ring-2 ring-sidebar",
                            value === "production"
                                ? "bg-primary"
                                : "bg-muted-foreground/50",
                        )}
                    />
                </span>
                <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                    <span className="block truncate text-[10.5px] leading-tight text-muted-foreground">
                        Environment
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5">
                        <span
                            aria-hidden="true"
                            className={cn(
                                "size-1.5 shrink-0 rounded-full",
                                value === "production"
                                    ? "bg-primary"
                                    : "bg-muted-foreground/50",
                            )}
                        />
                        <span className="truncate text-[12px] font-medium leading-tight">
                            {active.label}
                        </span>
                    </span>
                </span>
            </SelectTrigger>

            <SelectContent position="popper" sideOffset={6}>
                <SelectGroup>
                    {ITEMS.map((item) => (
                        <SelectItem
                            key={item.value}
                            value={item.value}
                            className="rounded-lg py-2 pl-2"
                        >
                            <span className="flex min-w-0 items-center gap-2.5">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "grid size-6 shrink-0 place-items-center rounded-md border border-border/70",
                                        item.value === "production"
                                            ? "bg-primary/20 text-foreground animate-pulse"
                                            : "bg-muted text-muted-foreground",
                                    )}
                                >
                                    {item.value === "production" ? (
                                        <Globe2
                                            className="size-3"
                                            strokeWidth={1.9}
                                        />
                                    ) : (
                                        <Code2
                                            className="size-3"
                                            strokeWidth={1.9}
                                        />
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[12.5px] font-medium leading-tight">
                                        {item.label}
                                    </span>
                                    <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-muted-foreground">
                                        {item.description}
                                    </span>
                                </span>
                            </span>
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
