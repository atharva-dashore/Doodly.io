import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * A printed card: rounded, panel-white, soft blue-tinted shadow. Used for the
 * canvas, panels, the example round and dialogs. `tilt` drops it on the
 * table at an angle, like a print pulled off the drum.
 */
type CardProps = HTMLAttributes<HTMLDivElement> & {
    tilt?: number;
    tone?: "panel" | "blank";
    elevation?: "card" | "panel";
};

export function Card({ tilt = 0, tone = "panel", elevation = "card", className, style, ...rest }: CardProps) {
    return (
        <div
            className={cn(
                "relative rounded-[22px]",
                tone === "blank" ? "bg-blank" : "bg-panel",
                elevation === "card" ? "shadow-[var(--shadow-card)]" : "shadow-[var(--shadow-panel)]",
                className
            )}
            style={tilt ? { rotate: `${tilt}deg`, ...style } : style}
            {...rest}
        />
    );
}
