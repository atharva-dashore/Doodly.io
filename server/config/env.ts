import { GAME_CONFIG } from "../../shared/game";
import { createLogger } from "../utils/logger";

const DEV_CLIENT_ORIGINS = ["http://localhost:3000"];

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
    createLogger("config").warn(
        "CLIENT_ORIGIN is not set — only localhost clients can connect. " +
            "Set CLIENT_ORIGIN to your frontend URL (comma-separate multiple)."
    );
}

/** Browser origins allowed to open a socket connection. */
export const CLIENT_ORIGINS: readonly string[] =
    configuredOrigins.length > 0 ? configuredOrigins : DEV_CLIENT_ORIGINS;

export const PORT = Number(process.env.PORT) || 5000;

/** How long a disconnected player keeps their seat. Overridable for ops/testing. */
export const RECONNECT_GRACE_MS =
    (Number(process.env.RECONNECT_GRACE_SECONDS) ||
        GAME_CONFIG.RECONNECT_GRACE_PERIOD) * 1000;

/** Largest single socket message accepted. Every legitimate payload is far below this. */
export const SOCKET_MAX_PAYLOAD_BYTES = 16 * 1024;
