import { useEffect, useRef } from "react";
import { play } from "@/lib/sound";
import { CHAT_MESSAGE_TYPE, type ChatMessage } from "../../../shared/chat";
import { GAME_STATE } from "../../../shared/gameState";
import type { PublicRoom } from "../../../shared/room";

/**
 * Plays the game's sounds off state it already has: phase changes, new chat
 * lines (correct / close guesses, joins) and the last-five-seconds tick.
 * Messages present on mount (history after a refresh) stay silent.
 */
export function useGameSounds(
    room: PublicRoom,
    messages: ChatMessage[],
    selfId: string | undefined,
    secondsLeft: number
) {
    const phaseRef = useRef(room.gameState);
    const seenRef = useRef<Set<string> | null>(null);
    const tickRef = useRef<number | null>(null);

    const selfName = room.players.find((player) => player.id === selfId)?.username;
    const isDrawer = selfId !== undefined && selfId === room.currentDrawerId;

    // Phase changes.
    useEffect(() => {
        if (phaseRef.current === room.gameState) return;
        phaseRef.current = room.gameState;

        if (room.gameState === GAME_STATE.WORD_SELECTION) play(isDrawer ? "yourTurn" : "turnStart");
        if (room.gameState === GAME_STATE.TURN_END) play("turnEnd");
        if (room.gameState === GAME_STATE.GAME_OVER) play("gameOver");
    }, [room.gameState, isDrawer]);

    // New chat lines.
    useEffect(() => {
        if (seenRef.current === null) {
            seenRef.current = new Set(messages.map((message) => message.id));
            return;
        }

        for (const message of messages) {
            if (seenRef.current.has(message.id)) continue;
            seenRef.current.add(message.id);

            if (message.type === CHAT_MESSAGE_TYPE.CLOSE_GUESS) {
                play("close");
            } else if (
                message.type === CHAT_MESSAGE_TYPE.SYSTEM &&
                message.message.endsWith("guessed the word!")
            ) {
                play(
                    selfName && message.message.startsWith(`${selfName} guessed`)
                        ? "correct"
                        : "someoneGuessed"
                );
            } else if (
                message.type === CHAT_MESSAGE_TYPE.SYSTEM &&
                message.message.endsWith("joined the room.")
            ) {
                play("join");
            }
        }
    }, [messages, selfName]);

    // Countdown tick in the last five seconds of drawing.
    useEffect(() => {
        if (room.gameState !== GAME_STATE.DRAWING || secondsLeft > 5 || secondsLeft <= 0) return;
        if (tickRef.current === secondsLeft) return;
        tickRef.current = secondsLeft;
        play("tick");
    }, [room.gameState, secondsLeft]);
}
