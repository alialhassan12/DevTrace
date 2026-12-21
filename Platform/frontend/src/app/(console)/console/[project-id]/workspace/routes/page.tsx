import type { Metadata } from "next";
import { RoutesScreen } from "@/src/screens/console/workspace/routesScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Routes — DevTrace",
    description:
        "Inspect request volume, error rate, and latency for every route in a DevTrace project.",
};

export default async function WorkspaceRoutesPage({
    params,
}: PageProps<"/console/[project-id]/workspace/routes">) {
    const { "project-id": projectId } = await params;

    return <RoutesScreen projectId={projectId} />;
}
