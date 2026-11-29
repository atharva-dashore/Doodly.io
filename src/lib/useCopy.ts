import { useCallback, useEffect, useState } from "react";

/** Copies text to the clipboard and reports "copied" for a moment afterwards. */
export function useCopy(resetMs = 1800): [boolean, (text: string) => Promise<void>] {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), resetMs);
        return () => clearTimeout(timer);
    }, [copied, resetMs]);

    const copy = useCallback(async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {
            // Clipboard blocked (insecure context / permissions): fall back to a prompt-free no-op.
            setCopied(false);
        }
    }, []);

    return [copied, copy];
}

/** The shareable link for a room: opening it offers to join. */
export function inviteLink(roomCode: string): string {
    return `${window.location.origin}/room/${roomCode}`;
}
