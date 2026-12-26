import type { Metadata } from "next";
import { PerformanceScreen } from "@/src/screens/console/workspace/performanceScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Performance - DevTrace",
    description:
        "Latency percentiles, trends, distribution, and slowest requests for a DevTrace project.",
};

export default async function WorkspacePerformancePage({
    params,
}: PageProps<"/console/[project-id]/workspace/performance">) {
    const { "project-id": projectId } = await params;

    return <PerformanceScreen projectId={projectId} />;
}
