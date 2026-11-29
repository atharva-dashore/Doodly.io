import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Display type printed in two inks, slightly out of register: a blue layer
 * over a pink one, offset a few pixels, both multiplied so the overlap goes
 * purple. The pink copy is aria-hidden — screen readers get the text once.
 *
 * `offset` is in em so the misregistration scales with the type.
 */
type MisprintProps = {
    as?: ElementType;
    children: ReactNode;
    className?: string;
    offset?: [number, number];
    /** Ink layers drift into register on mount (skipped under reduced motion). */
    animate?: boolean;
    id?: string;
};

export function Misprint({
    as: Tag = "span",
    children,
    className,
    offset = [0.045, 0.03],
    animate = false,
    id,
}: MisprintProps) {
    return (
        <Tag id={id} className={cn("relative inline-block font-display text-blue", className)}>
            <span
                aria-hidden="true"
                className={cn(
                    "pointer-events-none absolute left-0 top-0 select-none text-pink mix-blend-multiply",
                    animate && "animate-[register-in_700ms_var(--ease-out-expo)_both]"
                )}
                // Resting offset on `translate` so the entrance animation (on `transform`) composes with it.
                style={{ translate: `${offset[0]}em ${offset[1]}em` }}
            >
                {children}
            </span>
            <span className="relative mix-blend-multiply">{children}</span>
        </Tag>
    );
}
