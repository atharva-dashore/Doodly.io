import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/cn";

/**
 * Labelled pill input. The label is always real (visually hidden with
 * `hideLabel`); errors are announced and tied to the input; focus shows as a
 * thicker blue ring on the pill itself.
 */
type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
    label: string;
    hideLabel?: boolean;
    error?: string | null;
    hint?: ReactNode;
    size?: "lg" | "md";
    /** Extra classes for the outer wrapper. */
    wrapperClassName?: string;
    /** Forwarded to the <input> (React 19 passes refs as props). */
    ref?: Ref<HTMLInputElement>;
};

export function Field({
    label,
    hideLabel = false,
    error,
    hint,
    size = "md",
    id,
    className,
    wrapperClassName,
    ...rest
}: FieldProps) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const messageId = `${inputId}-message`;
    const message = error ?? hint;

    return (
        <div className={cn("flex min-w-0 flex-col gap-2", wrapperClassName)}>
            <label
                htmlFor={inputId}
                className={cn("text-[15px] font-extrabold text-ink", hideLabel && "sr-only-doodly")}
            >
                {label}
            </label>
            <input
                id={inputId}
                aria-invalid={error ? true : undefined}
                aria-describedby={message ? messageId : undefined}
                className={cn(
                    "w-full min-w-0 rounded-full border-blue bg-blank font-sans font-bold text-ink placeholder:font-semibold placeholder:text-ink-faint",
                    "transition-[box-shadow,border-color] duration-150 focus-visible:shadow-[0_0_0_3px_var(--color-blue)]",
                    size === "lg"
                        ? "h-[62px] border-[2.5px] px-6 text-[21px]"
                        : "h-12 border-2 px-5 text-base",
                    error && "border-pink-deep focus-visible:shadow-[0_0_0_3px_var(--color-pink-deep)]",
                    className
                )}
                {...rest}
            />
            {message ? (
                <p
                    id={messageId}
                    role={error ? "alert" : undefined}
                    className={cn("pl-5 text-sm", error ? "font-bold text-pink-deep" : "text-ink-muted")}
                >
                    {message}
                </p>
            ) : null}
        </div>
    );
}
