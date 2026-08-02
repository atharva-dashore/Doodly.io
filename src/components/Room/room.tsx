"use client";

// ============================================================================
// Imports
// ============================================================================

import { useEffect, useState } from "react";

// Layout / background components
import BlueprintBackground from "@/components/blueprintBackground/blueprintBackground";
import BlueprintFrame from "@/components/blueprintBackground/BlueprintFrame";

// UI sub-components
import RoundProgress from "./components/progressBar";
import Timer from "./components/Timer";
import PlayersPanel from "./UI/playerPanel";
import DrawArea from "./UI/drawArea";
import ChatArea from "./UI/chatArea";
import WordSelection from "./UI/wordSelection";
import WordSelectionWaiting from "./UI/wordSelectionWaiting";
import LobbyBanner from "./UI/lobbyBanner";
import TurnEnd from "./UI/turnEnd";
import GameOver from "./UI/gameOver";

// Third-party / assets
import Image from "next/image";
import { Files, Settings, Share2 } from "lucide-react";

// Fonts
import { oswald, raleway, raleway600 } from "@/lib/fonts";

// Shared types / enums
import { PublicRoom } from "../../../shared/room";
import { GAME_STATE } from "../../../shared/gameState";
import { ChatMessage } from "../../../shared/chat";

// ============================================================================
// Types
// ============================================================================

type RoomProps = {
    room: PublicRoom;
    socketId: string | undefined;
    onReady: () => void;
    onStart: () => void;
    onLeave: () => void;
    onSelectWord: (word: string) => void;
    messages: ChatMessage[];
    onSendMessage: (message: string) => void;
};

// ============================================================================
// Helper functions
// ============================================================================

/**
 * Returns the total duration (in seconds) of the current game phase,
 * used as the "total time" reference for the Timer component.
 */
function getPhaseDuration(room: PublicRoom): number {
    if (room.gameState === GAME_STATE.WORD_SELECTION) {
        return room.wordSelectionDuration;
    }

    return room.turnDuration;
}

/**
 * Determines what should be displayed in the "word" slot depending on
 * the current game state and whether the viewer is the drawer.
 */
function getWordDisplay(room: PublicRoom, isDrawer: boolean): string {
    // Drawer sees a prompt to pick a word during word selection
    if (room.gameState === GAME_STATE.WORD_SELECTION && isDrawer) {
        return "Pick a word";
    }

    // Otherwise, show the current word if one exists
    if (room.currentWord) {
        return room.currentWord;
    }

    // No word yet and game hasn't started
    if (room.gameState === GAME_STATE.LOBBY) {
        return "Waiting...";
    }

    // Fallback placeholder
    return "—";
}

// ============================================================================
// Component: RoomPage
// ============================================================================

const RoomPage = ({
    room,
    socketId,
    onReady,
    onStart,
    onLeave,
    onSelectWord,
    messages,
    onSendMessage,
}: RoomProps) => {
    // ---- Derived state -----------------------------------------------------
    const isDrawer = socketId === room.currentDrawerId;
    const isHost = socketId === room.hostSocketId;
    const canDraw = isDrawer && room.gameState === GAME_STATE.DRAWING;

    // ---- Local state: countdown timer --------------------------------------
    const [timeLeft, setTimeLeft] = useState(room.remainingTime);

    // Keep the displayed countdown in sync with the server-provided
    // phase end timestamp, ticking down every 250ms for smooth updates.
    useEffect(() => {
        if (!room.phaseEndsAt) {
            setTimeLeft(room.remainingTime);
            return;
        }

        const tick = () => {
            setTimeLeft(
                Math.max(0, Math.ceil((room.phaseEndsAt! - Date.now()) / 1000))
            );
        };

        tick();
        const intervalId = setInterval(tick, 250);
        return () => clearInterval(intervalId);
    }, [room.phaseEndsAt, room.remainingTime]);

    // Show the word-selection overlay only to the drawer, during the
    // word selection phase, and only if word options are available.
    const isWordSelection = room.gameState === GAME_STATE.WORD_SELECTION;
    const showWordSelection =
        isWordSelection && isDrawer && !!room.wordOptions?.length;

    // Everyone else gets a waiting view instead of a blank screen.
    const showWaitingForWord = isWordSelection && !isDrawer;
    const drawerName =
        room.players.find((player) => player.id === room.currentDrawerId)
            ?.username ?? "The drawer";

    const isLobby = room.gameState === GAME_STATE.LOBBY;

    const isTurnEnd = room.gameState === GAME_STATE.TURN_END;

    const isGameOver = room.gameState === GAME_STATE.GAME_OVER;

    // ---- Render -------------------------------------------------------------
    return (
        <BlueprintBackground>
            <BlueprintFrame>
                <div className="relative h-[calc(100vh-32px)] px-4 flex flex-col">

                    {/* ================================================== */}
                    {/* Decorative corner/edge images                      */}
                    {/* ================================================== */}
                    <Image
                        src="/paper_clip.png"
                        alt=""
                        width={185}
                        height={185}
                        draggable={false}
                        className="hidden lg:block absolute -top-2 -left-1 pointer-events-none select-none"
                    />
                    <Image
                        src="/torn.png"
                        alt=""
                        width={120}
                        height={118}
                        draggable={false}
                        className="hidden lg:block absolute -top-2 -right-1 pointer-events-none select-none"
                    />
                    <Image
                        src="/paper_plane.png"
                        alt=""
                        width={140}
                        height={150}
                        draggable={false}
                        className="hidden lg:block absolute bottom-0 left-0 pointer-events-none select-none"
                    />
                    <Image
                        src="/pencil.png"
                        alt=""
                        width={65}
                        height={150}
                        draggable={false}
                        className="hidden lg:block absolute bottom-3 right-3 pointer-events-none select-none"
                    />

                    {/* ================================================== */}
                    {/* Top bar: round progress / word display / timer     */}
                    {/* ================================================== */}
                    <div className="border- border-fuchsia-500 p-4 flex items-center justify-around">

                        {/* Round progress indicator */}
                        <div>
                            <RoundProgress
                                currentRound={room.currentRound}
                                totalRounds={room.maxRounds}
                            />
                        </div>

                        {/* Word / lobby label */}
                        <div className="border-0 flex flex-col items-center">
                            <div className={`text-2xl tracking-wide ${oswald.className}`}>
                                {room.gameState === GAME_STATE.LOBBY
                                    ? "Lobby"
                                    : "Word"}
                            </div>
                            <div className="text-4xl tracking-wider">
                                {getWordDisplay(room, isDrawer)}
                            </div>
                            <Image src="/dash.png" alt="dash" width={220} height={24} />
                        </div>

                        {/* Countdown timer */}
                        <div>
                            <Timer
                                timeLeft={timeLeft}
                                totalTime={getPhaseDuration(room)}
                            />
                        </div>
                    </div>

                    {/* ================================================== */}
                    {/* Main game area: players / draw canvas / chat       */}
                    {/* ================================================== */}
                    <div className="border- border-black flex-1 min-h-0 flex p-2 relative">
                        {/* Left panel: player list */}
                        <PlayersPanel players={room.players} isLobby={isLobby} />

                        {/* Center: drawing canvas + lobby overlay + word selection overlay */}
                        <div className="flex-1 relative flex items-center justify-center">
                            <DrawArea roomCode={room.roomCode} canDraw={canDraw} currentTurn={room.currentTurn} />

                            {/* Lobby controls overlay directly over canvas */}
                            {isLobby && (
                                <LobbyBanner onReady={onReady} onStart={onStart} isHost={isHost} />
                            )}

                            {/* Word selection overlay */}
                            {showWordSelection && (
                                <WordSelection room={room} onSelectWord={onSelectWord} />
                            )}

                            {/* Waiting view for everyone but the drawer during word selection */}
                            {showWaitingForWord && (
                                <WordSelectionWaiting
                                    drawerName={drawerName}
                                    timeLeft={timeLeft}
                                    totalTime={room.wordSelectionDuration}
                                />
                            )}

                            {isTurnEnd && (
                                <TurnEnd room={room} />
                            )}

                            {isGameOver && (
                                <GameOver room={room} />
                            )}



                        </div>

                        {/* Right panel: chat */}
                        <ChatArea messages={messages} onSendMessage={onSendMessage} />
                    </div>

                    {/* ================================================== */}
                    {/* Footer: room code / leave room / share & settings  */}
                    {/* ================================================== */}
                    <div
                        className={`border-t border-white/45 m-2 ${raleway.className} p-3 w-[80%] self-center flex items-center justify-between`}
                    >
                        {/* Room code + copy icon */}
                        <div className="flex gap-4 text-sm items-center">
                            <p>ROOM CODE:</p>
                            <p>{room.roomCode}</p>
                            <Files
                                size={25}
                                className="hover:bg-white/10 transition-all p-1 cursor-pointer"
                            />
                        </div>

                        {/* Leave room button */}
                        <button
                            type="button"
                            onClick={onLeave}
                            className="border p-3 px-8 mr-30 hover:bg-white/5 transition-all cursor-pointer"
                        >
                            LEAVE ROOM
                        </button>

                        {/* Share / settings icon buttons */}
                        <div className="flex gap-5 items-center">
                            <button
                                type="button"
                                className="border p-2 hover:bg-white/5 transition-all cursor-pointer"
                            >
                                <Share2 />
                            </button>
                            <button
                                type="button"
                                className="border p-2 hover:bg-white/5 transition-all cursor-pointer"
                            >
                                <Settings />
                            </button>
                        </div>
                    </div>

                    {/* ================================================== */}
                    {/* Debug panel (dev-only, fixed overlay)              */}
                    {/* ================================================== */}
                    {process.env.NODE_ENV === "development" && (
                        <div className={` ${raleway.className} text-xs fixed bottom-4 left-4 z-50 w-80 rounded border border-white/30 bg-black/80 p-4 text-white`}>
                            <div>Game State: {room.gameState}</div>
                            <div>Drawer: {room.currentDrawerId ?? "-"}</div>
                            <div>Round: {room.currentRound} / {room.maxRounds}</div>
                            <div>Turn: {room.currentTurn}</div>
                            <div>Time Left: {timeLeft}</div>
                            <div>Phase Ends At: {room.phaseEndsAt ?? "-"}</div>
                            <div>Current Word: {room.currentWord ?? "-"}</div>
                            <div>
                                Word Options:
                                {room.wordOptions?.length
                                    ? room.wordOptions.join(", ")
                                    : "-"}
                            </div>
                        </div>
                    )}

                </div>
            </BlueprintFrame>
        </BlueprintBackground>
    );
};

export default RoomPage;