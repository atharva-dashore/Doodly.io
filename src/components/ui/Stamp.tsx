import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

/**
 * Status chip. Every player state has its own ink, shape AND icon + words,
 * so state never relies on colour alone:
 *   drawing  — pink wash, pencil (the drawer's ink)
 *   guessed  — solid overlap purple, check (blue landed on pink)
 *   guessing — blue ring, no fill
 *   away     — faint, wifi-off (reconnect grace period)
 *   host     — solid blue, crown
 *   ready    — overlap purple, check
 *   waiting  — dashed ring
 */
export type StampKind = "drawing" | "guessed" | "guessing" | "away" | "host" | "ready" | "waiting";

const KIND: Record<StampKind, { className: string; icon?: IconName }> = {
    drawing: { className: "bg-pink-wash text-pink-deep", icon: "pencil" },
    guessed: { className: "bg-overlap text-panel", icon: "check" },
    guessing: { className: "border-[1.5px] border-blue text-blue" },
    away: { className: "text-ink-faint", icon: "wifiOff" },
    host: { className: "bg-blue text-panel", icon: "crown" },
    ready: { className: "bg-overlap text-panel", icon: "check" },
    waiting: { className: "border-[1.5px] border-dashed border-ink-faint text-ink-muted" },
};

export function Stamp({
    kind,
    children,
    className,
}: {
    kind: StampKind;
    children: ReactNode;
    className?: string;
}) {
    const { className: kindClass, icon } = KIND[kind];

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-extrabold leading-[1.35]",
                kindClass,
                className
            )}
        >
            {icon ? <Icon name={icon} size={12} strokeWidth={2.8} /> : null}
            {children}
        </span>
    );
}
