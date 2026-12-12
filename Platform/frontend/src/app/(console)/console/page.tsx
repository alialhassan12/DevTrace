import type { Metadata } from "next";
import { ProjectsScreen } from "@/src/screens/console/projectsScreen";

// The console layout renders the page only for a signed-in session, so Next's
// instant-navigation validator can't walk this segment during prerender.
export const instant = false;

export const metadata: Metadata = {
    title: "Projects — DevTrace",
    description:
        "Every service you send to DevTrace, with its API key prefix and status.",
};

export default function ConsolePage() {
    return <ProjectsScreen />;
}
