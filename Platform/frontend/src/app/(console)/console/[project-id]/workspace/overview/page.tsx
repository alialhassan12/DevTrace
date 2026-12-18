import type { Metadata } from "next";
import { OverviewScreen } from "@/src/screens/console/workspace/overviewScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Overview — DevTrace",
    description:
        "Live request volume, error rate, latency, and recent activity for a DevTrace project.",
};

export default async function WorkspaceOverviewPage({
    params,
}: PageProps<"/console/[project-id]/workspace/overview">) {
    const { "project-id": projectId } = await params;

    return <OverviewScreen projectId={projectId} />;
}
