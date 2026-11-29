/**
 * Minimal leveled logger: `2026-11-29T10:00:00.000Z INFO  [room] created {"roomCode":"AB12CD"}`.
 *
 * Level comes from LOG_LEVEL (debug | info | warn | error); defaults to
 * "info" in production and "debug" otherwise. Never pass secrets (session
 * tokens) or chat content as metadata.
 */
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof LEVELS;

function resolveThreshold(): number {
    const configured = process.env.LOG_LEVEL?.toLowerCase();

    if (configured && configured in LEVELS) {
        return LEVELS[configured as Level];
    }

    return process.env.NODE_ENV === "production" ? LEVELS.info : LEVELS.debug;
}

const threshold = resolveThreshold();

function formatMeta(meta: unknown): string {
    if (meta === undefined) {
        return "";
    }

    if (meta instanceof Error) {
        return ` ${meta.stack ?? meta.message}`;
    }

    try {
        return ` ${JSON.stringify(meta)}`;
    } catch {
        return " [unserializable]";
    }
}

export interface Logger {
    debug(message: string, meta?: unknown): void;
    info(message: string, meta?: unknown): void;
    warn(message: string, meta?: unknown): void;
    error(message: string, meta?: unknown): void;
}

export function createLogger(scope: string): Logger {
    const write = (level: Level, message: string, meta?: unknown) => {
        if (LEVELS[level] < threshold) {
            return;
        }

        const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${scope}] ${message}${formatMeta(meta)}`;

        if (level === "error") console.error(line);
        else if (level === "warn") console.warn(line);
        else console.log(line);
    };

    return {
        debug: (message, meta) => write("debug", message, meta),
        info: (message, meta) => write("info", message, meta),
        warn: (message, meta) => write("warn", message, meta),
        error: (message, meta) => write("error", message, meta),
    };
}
