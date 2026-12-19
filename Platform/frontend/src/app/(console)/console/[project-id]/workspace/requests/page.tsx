import type { Metadata } from "next";
import { RequestsScreen } from "@/src/screens/console/workspace/requestsScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Requests — DevTrace",
    description:
        "Inspect and filter the requests captured by a DevTrace project.",
};

export default async function WorkspaceRequestsPage({
    params,
}: PageProps<"/console/[project-id]/workspace/requests">) {
    const { "project-id": projectId } = await params;

    return <RequestsScreen projectId={projectId} />;
}
