import type { SVGProps } from "react";

/**
 * One consistent hand-tooled stroke icon set (24px grid, 2.2 stroke, round
 * caps). Decorative by default; pass `label` to expose an icon to screen
 * readers when it stands alone.
 */
const PATHS = {
    soundOn: ["M4 9v6h4l5 4V5L8 9z", "M16.5 8.5a5 5 0 0 1 0 7", "M19 6a8.5 8.5 0 0 1 0 12"],
    soundOff: ["M4 9v6h4l5 4V5L8 9z", "M16 9l5 5", "M21 9l-5 5"],
    send: ["M5 12h13", "M13 6l6 6-6 6"],
    pencil: ["M4 20l4-1 11-11-3-3L5 16z", "M14 7l3 3"],
    eraser: ["M8 20h12", "M5.5 15.5l9-9 5 5-6.5 6.5H9z", "M9.5 11.5l5 5"],
    trash: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 13h10l1-13", "M9 7V4h6v3"],
    undo: ["M9 14L4 9l5-5", "M4 9h10.5a5.5 5.5 0 0 1 0 11H11"],
    crown: ["M3 18h18", "M4 16L3 7l5 4 4-6 4 6 5-4-1 9z"],
    copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
    link: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"],
    leave: ["M14 4h5v16h-5", "M10 8l-4 4 4 4", "M6 12h10"],
    settings: ["M4 6h10", "M18 6h2", "M4 12h4", "M12 12h8", "M4 18h12", "M20 18h0", "M14 4v4", "M8 10v4", "M16 16v4"],
    check: ["M5 12.5l4.5 4.5L19 7"],
    close: ["M6 6l12 12", "M18 6L6 18"],
    users: ["M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M2 21a7 7 0 0 1 14 0", "M16 3.5a4 4 0 0 1 0 7.5", "M22 21a7 7 0 0 0-4-6.3"],
    chat: ["M4 5h16v11H9l-5 4z"],
    kick: ["M5 5l14 14", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"],
    clock: ["M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M12 9v4l2.5 2", "M9 2h6"],
    wifiOff: ["M2 8.5a15 15 0 0 1 20 0", "M5.5 12a10 10 0 0 1 13 0", "M9 15.5a5 5 0 0 1 6 0", "M3 3l18 18"],
    arrowRight: ["M5 12h14", "M13 6l6 6-6 6"],
} as const;

export type IconName = keyof typeof PATHS;

type IconProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
    name: IconName;
    size?: number;
    /** Accessible name; omit for decorative icons. */
    label?: string;
};

export function Icon({ name, size = 22, label, strokeWidth = 2.2, ...rest }: IconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            focusable="false"
            {...rest}
        >
            {PATHS[name].map((d) => (
                <path key={d} d={d} />
            ))}
        </svg>
    );
}
