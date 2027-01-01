"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Code2, Globe2, Loader2 } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
} from "@/components/ui/select";
import { useEnvironments } from "@/src/hooks/useEnvironment";
import {
    formatEnvironmentLabel,
    isProductionEnvironment,
    type Environment,
} from "@/src/types/environment";
import { cn } from "@/lib/utils";

export default function EnvironmentSelector({
    projectId,
    environment,
    environmentId,
}: {
    projectId: string;
    environment: Environment | null;
    environmentId: string | null;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [open, setOpen] = useState(false);

    const { data, isFetching, isError, isPending, refetch } = useEnvironments(
        projectId,
        { enabled: open },
    );

    const environments = data ?? [];
    const active =
        environment ??
        environments.find((item) => item.id === environmentId) ??
        null;
    const activeIsProduction = active
        ? isProductionEnvironment(active)
        : false;
    const activeLabel = active
        ? formatEnvironmentLabel(active)
        : isError
          ? "Unavailable"
          : "Loading…";

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (nextOpen) {
            void refetch();
        }
    };

    const handleValueChange = (next: string) => {
        if (!next || next === environmentId) return;

        const params = new URLSearchParams(searchParams.toString());
        params.set("environment_id", next);
        params.delete("environment");

        const hash = window.location.hash;
        router.replace(`${pathname}?${params.toString()}${hash}`, {
            scroll: false,
        });
    };

    return (
        <Select
            value={environmentId ?? ""}
            onValueChange={handleValueChange}
            open={open}
            onOpenChange={handleOpenChange}
        >
            <SelectTrigger
                aria-label="Environment"
                title={`Environment: ${activeLabel}`}
                className="h-auto w-full min-w-0 gap-2 rounded-none border-transparent bg-transparent py-1.5 text-left shadow-none hover:bg-sidebar-accent focus-visible:ring-3 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:py-0 group-data-[collapsible=icon]:[&>svg:last-child]:hidden"
            >
                <span
                    aria-hidden="true"
                    className="relative hidden size-8 shrink-0 place-items-center group-data-[collapsible=icon]:grid"
                >
                    {activeIsProduction ? (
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
                            activeIsProduction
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
                                active
                                    ? activeIsProduction
                                        ? "bg-primary"
                                        : "bg-muted-foreground/50"
                                    : "bg-muted-foreground/30",
                            )}
                        />
                        <span className="truncate text-[12px] font-medium leading-tight">
                            {activeLabel}
                        </span>
                    </span>
                </span>
            </SelectTrigger>

            <SelectContent position="popper" sideOffset={6}>
                {isPending && environments.length === 0 ? (
                    <div className="flex items-center gap-2 px-2 py-2 text-[11.5px] text-muted-foreground">
                        <Loader2
                            className="size-3.5 animate-spin"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        Loading environments…
                    </div>
                ) : null}

                {isError ? (
                    <div className="px-2 py-2 text-[11.5px] text-destructive">
                        Couldn&apos;t load environments.
                    </div>
                ) : null}

                <SelectGroup>
                    {environments.map((item) => {
                        const production = isProductionEnvironment(item);
                        const description =
                            item.description?.trim() ||
                            (production
                                ? "Live customer traffic"
                                : "Project traffic");

                        return (
                            <SelectItem
                                key={item.id}
                                value={item.id}
                                className="rounded-lg py-2 pl-2"
                            >
                                <span className="flex min-w-0 items-center gap-2.5">
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "grid size-6 shrink-0 place-items-center rounded-md border border-border/70",
                                            production
                                                ? "bg-primary/20 text-foreground"
                                                : "bg-muted text-muted-foreground",
                                        )}
                                    >
                                        {production ? (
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
                                        <span className="flex min-w-0 items-center gap-1.5">
                                            <span className="block truncate text-[12.5px] font-medium leading-tight">
                                                {formatEnvironmentLabel(item)}
                                            </span>
                                            {item.is_default ? (
                                                <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wide text-muted-foreground">
                                                    Default
                                                </span>
                                            ) : null}
                                        </span>
                                        <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-muted-foreground">
                                            {description}
                                        </span>
                                    </span>
                                </span>
                            </SelectItem>
                        );
                    })}
                </SelectGroup>

                {isFetching && environments.length > 0 ? (
                    <div className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 text-[10.5px] text-muted-foreground">
                        <Loader2
                            className="size-3 animate-spin"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        Refreshing environments…
                    </div>
                ) : null}
            </SelectContent>
        </Select>
    );
}
