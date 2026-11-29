import { ImageResponse } from "next/og";

// The card a shared Doodly link unfurls into: the home page's headline,
// printed in two inks, with the overprinting circles.
export const alt = "Doodly — draw. guess. gotcha. A multiplayer drawing and guessing game.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Satori needs TTF/OTF; ask Google Fonts for it (falls back to the default face). */
async function loadBagel(): Promise<ArrayBuffer | null> {
    try {
        const css = await (await fetch("https://fonts.googleapis.com/css2?family=Bagel+Fat+One")).text();
        const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
        return url ? await (await fetch(url)).arrayBuffer() : null;
    } catch {
        return null;
    }
}

export default async function OpenGraphImage() {
    const bagel = await loadBagel();
    const display = bagel ? "Bagel" : "sans-serif";
    const lines = ["draw.", "guess.", "gotcha."];

    return new ImageResponse(
        <div
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                background: "#E9EAE5",
                position: "relative",
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    position: "absolute",
                    right: -90,
                    top: 40,
                    width: 480,
                    height: 480,
                    borderRadius: 999,
                    background: "#FF48B0",
                }}
            />
            <div
                style={{
                    position: "absolute",
                    right: 150,
                    top: 230,
                    width: 420,
                    height: 420,
                    borderRadius: 999,
                    background: "#2F7FD0",
                    opacity: 0.92,
                }}
            />

            <div style={{ display: "flex", flexDirection: "column", padding: "64px 72px", gap: 28 }}>
                <div style={{ display: "flex", fontFamily: display, fontSize: 52, color: "#2B4BA8" }}>
                    doodly
                </div>
                <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
                    {lines.map((line, i) => (
                        <div key={line} style={{ display: "flex", position: "relative", height: 132 }}>
                            <span
                                style={{
                                    position: "absolute",
                                    left: 7,
                                    top: 5 + i * 0,
                                    fontFamily: display,
                                    fontSize: 140,
                                    lineHeight: 1,
                                    color: "#FF48B0",
                                }}
                            >
                                {line}
                            </span>
                            <span
                                style={{
                                    position: "relative",
                                    fontFamily: display,
                                    fontSize: 140,
                                    lineHeight: 1,
                                    color: "#1B2A66",
                                }}
                            >
                                {line}
                            </span>
                        </div>
                    ))}
                </div>
                <div style={{ display: "flex", fontSize: 30, color: "#1B2A66", fontWeight: 600 }}>
                    A multiplayer drawing &amp; guessing game
                </div>
            </div>
        </div>,
        { ...size, fonts: bagel ? [{ name: "Bagel", data: bagel, style: "normal", weight: 400 }] : undefined }
    );
}
