import type { Metadata } from "next";
import { SettingsScreen } from "@/src/screens/console/workspace/settingsScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Settings - DevTrace",
    description:
        "Manage project details, API key access, and deletion for a DevTrace project.",
};

export default async function WorkspaceSettingsPage({
    params,
}: PageProps<"/console/[project-id]/workspace/settings">) {
    const { "project-id": projectId } = await params;

    return <SettingsScreen projectId={projectId} />;
}
