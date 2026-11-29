import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
    // Absolute URLs for the social preview card.
    metadataBase: new URL("https://doodly-io.vercel.app"),
    title: {
        default: "Doodly — draw it, guess it, beat strangers",
        template: "%s · Doodly",
    },
    description:
        "A real-time multiplayer drawing and guessing game. No sign-up: pick a name and you're in a game in seconds.",
    applicationName: "Doodly",
};

export const viewport: Viewport = {
    themeColor: "#E9EAE5",
    colorScheme: "light",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`${fontVariables} h-full antialiased`}>
            <body className="min-h-full bg-paper font-sans text-ink">{children}</body>
        </html>
    );
}
