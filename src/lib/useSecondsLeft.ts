import { useEffect, useState } from "react";

/**
 * Whole seconds until `endsAt` (a server timestamp), re-rendering 4×/second
 * while a phase is running. 0 when there's no timed phase.
 */
export function useSecondsLeft(endsAt: number | null): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!endsAt) return;
        const timer = setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(timer);
    }, [endsAt]);

    return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
}
