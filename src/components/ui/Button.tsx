import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Two Ink buttons — pills, printed.
 *  - primary: federal-blue pill with its pink layer printed a hair off register
 *             (the offset slides further on hover, snaps back on press). One per screen.
 *  - overlap: purple — confirm / success-adjacent actions (ready up, start).
 *  - outline: 2px blue rule — everyday actions.
 *  - quiet:   pale blue fill — alternatives and tertiary actions.
 *  - danger:  pink-deep fill — destructive (kick, leave mid-game).
 */
type Variant = "primary" | "overlap" | "outline" | "quiet" | "danger";
type Size = "lg" | "md" | "sm";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
};

const VARIANTS: Record<Variant, string> = {
    primary:
        "bg-blue text-panel font-display shadow-[4px_3px_0_0_var(--color-pink)] hover:shadow-[7px_5px_0_0_var(--color-pink)] active:shadow-[1px_1px_0_0_var(--color-pink)]",
    overlap: "bg-overlap text-panel font-bold hover:brightness-110",
    outline: "border-2 border-blue text-blue font-bold hover:bg-blue/[0.07]",
    quiet: "bg-blue-mist text-ink font-bold hover:bg-[#c9cce0]",
    danger: "bg-pink-deep text-panel font-bold hover:brightness-110",
};

const SIZES: Record<Size, string> = {
    lg: "h-[62px] px-9 text-[26px]",
    md: "h-12 px-6 text-base",
    sm: "h-11 px-5 text-[15px]",
};

export function Button({
    variant = "outline",
    size = "md",
    className,
    type = "button",
    ...rest
}: ButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-full",
                "transition-[transform,box-shadow,background-color,filter] duration-200 ease-[var(--ease-out-quart)]",
                "active:scale-[0.97]",
                "disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none",
                VARIANTS[variant],
                variant === "primary" && size !== "lg" ? "h-12 px-7 text-[19px]" : SIZES[size],
                className
            )}
            {...rest}
        />
    );
}

/** Round icon-only button (44px target). `label` is required for screen readers. */
type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string;
    variant?: "outline" | "solid" | "ghost";
};

export function IconButton({
    label,
    variant = "outline",
    className,
    type = "button",
    ...rest
}: IconButtonProps) {
    return (
        <button
            type={type}
            aria-label={label}
            title={label}
            className={cn(
                "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[transform,background-color] duration-150 active:scale-[0.94]",
                "disabled:cursor-not-allowed disabled:opacity-45",
                variant === "outline" && "border-2 border-blue text-blue hover:bg-blue/[0.08]",
                variant === "solid" && "bg-blue text-panel hover:brightness-110",
                variant === "ghost" && "text-blue hover:bg-blue/[0.08]",
                className
            )}
            {...rest}
        />
    );
}
