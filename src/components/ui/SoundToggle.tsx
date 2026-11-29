"use client";

import { useSyncExternalStore } from "react";
import { isMuted, play, setMuted, subscribeMuted } from "@/lib/sound";
import { IconButton } from "./Button";
import { Icon } from "./Icon";

/** Persistent mute switch. Unmuting plays a tiny blip so you know it's on. */
export function SoundToggle() {
    const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);

    return (
        <IconButton
            label={muted ? "Turn sound on" : "Mute sound"}
            aria-pressed={!muted}
            onClick={() => {
                setMuted(!muted);
                if (muted) play("join");
            }}
        >
            <Icon name={muted ? "soundOff" : "soundOn"} size={20} />
        </IconButton>
    );
}
