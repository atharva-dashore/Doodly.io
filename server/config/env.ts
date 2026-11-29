import { GAME_CONFIG } from "../../shared/game";
import { createLogger } from "../utils/logger";

/** The live frontend plus local development — allowed even with no env config. */
const DEFAULT_CLIENT_ORIGINS = [
    "https://doodly-io.vercel.app",
    "http://localhost:3000",
];

/** Origins are compared exactly, so normalize: trim, drop trailing slashes. */
function parseOrigins(value: string | undefined): string[] {
    if (!value) {
        return [];
    }

    return value
        .split(",")
        .map((origin) => origin.trim().replace(/\/+$/, ""))
        .filter(Boolean);
}

const configuredOrigins = parseOrigins(process.env.CLIENT_ORIGIN);

if (configuredOrigins.length === 0 && process.env.NODE_ENV === "production") {
    createLogger("config").info(
        `CLIENT_ORIGIN not set — using defaults: ${DEFAULT_CLIENT_ORIGINS.join(", ")}`
    );
}

/**
 * Browser origins allowed to open a socket connection. CLIENT_ORIGIN
 * (comma-separated) replaces the defaults entirely when set — e.g. to add a
 * custom domain or a Vercel preview URL, list every origin you need.
 */
export const CLIENT_ORIGINS: readonly string[] =
    configuredOrigins.length > 0 ? configuredOrigins : DEFAULT_CLIENT_ORIGINS;

export const PORT = Number(process.env.PORT) || 5000;

/** How long a disconnected player keeps their seat. Overridable for ops/testing. */
export const RECONNECT_GRACE_MS =
    (Number(process.env.RECONNECT_GRACE_SECONDS) ||
        GAME_CONFIG.RECONNECT_GRACE_PERIOD) * 1000;

/** Largest single socket message accepted. Every legitimate payload is far below this. */
export const SOCKET_MAX_PAYLOAD_BYTES = 16 * 1024;
