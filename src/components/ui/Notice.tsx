"use client";

import { useEffect } from "react";
import { friendlyError } from "@/lib/errors";
import { Icon } from "./Icon";

/**
 * Error notice: a printed card with a thick pink rule, pinned bottom-right.
 * Takes a raw server code or a sentence and always shows the friendly
 * sentence. Auto-dismisses after `timeoutMs`; announced politely.
 */
export function Notice({
    message,
    onClose,
    timeoutMs = 4500,
}: {
    message: string | null | undefined;
    onClose: () => void;
    timeoutMs?: number;
}) {
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(onClose, timeoutMs);
        return () => clearTimeout(timer);
    }, [message, onClose, timeoutMs]);

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex justify-end sm:inset-x-auto sm:right-6 sm:bottom-6"
        >
            {message ? (
                <div
                    role="status"
                    className="pointer-events-auto flex max-w-[420px] items-start gap-3 rounded-[18px] border-[3px] border-pink bg-panel py-3 pl-5 pr-3 text-[15px] font-bold text-ink shadow-[var(--shadow-card)] animate-[notice-in_320ms_var(--ease-out-expo)]"
                >
                    <span className="pt-1">{friendlyError(message)}</span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Dismiss"
                        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-blue hover:bg-blue/10"
                    >
                        <Icon name="close" size={18} strokeWidth={2.6} />
                    </button>
                </div>
            ) : null}
        </div>
    );
}
