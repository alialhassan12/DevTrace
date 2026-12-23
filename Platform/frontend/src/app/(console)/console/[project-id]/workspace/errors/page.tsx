import type { Metadata } from "next";
import { ErrorsScreen } from "@/src/screens/console/workspace/errorsScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Errors — DevTrace",
    description:
        "Inspect unhandled exceptions and 5xx responses across a DevTrace project.",
};

export default async function WorkspaceErrorsPage({
    params,
}: PageProps<"/console/[project-id]/workspace/errors">) {
    const { "project-id": projectId } = await params;

    return <ErrorsScreen projectId={projectId} />;
}
