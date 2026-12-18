import type { Metadata } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google"; // taste-skill-ignore: Geist Mono is used for code samples only
import "./globals.css";
import { cn } from "@/lib/utils";
import { QueryProvider } from "../providers/QueryProvider";
import { TooltipProvider } from "@/components/ui/tooltip";

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const monoFont = Geist_Mono({
    // taste-skill-ignore: code samples only
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "DevTrace · Request tracing for your apps",
    description:
        "Record one structured event per request and see it live in your dashboard. Batched delivery, retries, and clean shutdown built in.",
};

/* Runs before the first paint: applies the stored theme, otherwise the system
   one. It is inline and synchronous, so there is no flash of the wrong theme. */
const themeScript = `(function(){try{var t=localStorage.getItem("devtrace-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={cn(
                "h-full",
                "antialiased",
                geistSans.variable,
                monoFont.variable,
                "font-sans",
                spaceGrotesk.variable,
            )}
        >
            <body className="min-h-full flex flex-col">
                <script dangerouslySetInnerHTML={{ __html: themeScript }} />
                <QueryProvider>
                    <TooltipProvider>{children}</TooltipProvider>
                </QueryProvider>
            </body>
        </html>
    );
}
