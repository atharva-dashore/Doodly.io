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
import Toast from "../components/toast";

// Third-party / assets
import Image from "next/image";
import { Files, Settings, Share2, Users, MessageSquare } from "lucide-react";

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
    onReturnToLobby: () => void;
    messages: ChatMessage[];
    onSendMessage: (message: string) => void;
    error?: string | null;
    onDismissError?: () => void;
};

// ============================================================================
// Helper functions
// ============================================================================

/**
 * Total duration (seconds) of the current phase — the Timer bar's 100%.
 * Comes from the server so every phase (incl. turn-end / game-over) is right.
 */
function getPhaseDuration(room: PublicRoom): number {
    return room.phaseDuration || room.turnDuration;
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
    onReturnToLobby,
    messages,
    onSendMessage,
    error,
    onDismissError,
}: RoomProps) => {
    // ---- Derived state -----------------------------------------------------
    const isDrawer = socketId === room.currentDrawerId;
    const isHost = socketId === room.hostId;
    const canDraw = isDrawer && room.gameState === GAME_STATE.DRAWING;

    // ---- Local state: countdown timer --------------------------------------
    const [timeLeft, setTimeLeft] = useState(room.remainingTime);

    // ---- Local state: mobile/tablet panel drawers --------------------------
    const [isPlayersOpen, setIsPlayersOpen] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);

    // Auto-dismiss the error toast after a few seconds, same as Home's.
    useEffect(() => {
        if (!error) return;

        const timeout = setTimeout(() => onDismissError?.(), 4000);
        return () => clearTimeout(timeout);
    }, [error, onDismissError]);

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
                <div className="relative h-[calc(100vh-32px)] overflow-hidden px-2 sm:px-4 flex flex-col">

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
                        className="hidden lg:block absolute bottom-0 left-0 pointer-events-none select-none z-1"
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
                    <div className="border- border-fuchsia-500 px-2 py-1.5 min-[600px]:p-2.5 min-[900px]:p-4 flex flex-col min-[600px]:flex-row items-center justify-center min-[600px]:justify-around gap-3 min-[600px]:gap-x-6 min-[600px]:gap-y-2">

                        {/* Word / lobby label */}
                        <div className="border-0 flex flex-col items-center shrink-0 min-[600px]:order-2">
                            <div className={`text-sm min-[440px]:text-base min-[600px]:text-lg min-[900px]:text-xl xl:text-2xl tracking-wide ${oswald.className}`}>
                                {room.gameState === GAME_STATE.LOBBY
                                    ? "Lobby"
                                    : "Word"}
                            </div>
                            <div className="text-2xl min-[600px]:text-2xl min-[900px]:text-3xl xl:text-4xl tracking-wider">
                                {getWordDisplay(room, isDrawer)}
                            </div>
                            <Image src="/dash.png" alt="dash" width={220} height={24} className="block w-[110px] min-[440px]:w-[130px] min-[600px]:w-[150px] min-[900px]:w-[220px] h-auto" />
                        </div>

                        {/* Round + Timer: one compact row on mobile, dissolves back into
                            the header's main row (via display:contents) at >=600px so the
                            two can flank the word block exactly as in the tablet/desktop layout */}
                        <div className="flex flex-row flex-wrap items-start justify-center gap-x-4 gap-y-2 min-[600px]:contents">
                            {/* Round progress indicator */}
                            <div className="shrink-0 min-[600px]:order-1">
                                <RoundProgress
                                    currentRound={room.currentRound}
                                    totalRounds={room.maxRounds}
                                />
                            </div>

                            {/* Countdown timer */}
                            <div className="shrink-0 min-[600px]:order-3">
                                <Timer
                                    timeLeft={timeLeft}
                                    totalTime={getPhaseDuration(room)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* ================================================== */}
                    {/* Main game area: players / draw canvas / chat       */}
                    {/* ================================================== */}
                    <div className="flex-1 min-h-0 flex p-1 sm:p-2 gap-1 sm:gap-2 relative">
                        {/* Left panel: player list */}
                        <PlayersPanel
                            players={room.players}
                            isLobby={isLobby}
                            currentSocketId={socketId}
                            onReady={onReady}
                            isHost={isHost}
                            onStart={onStart}
                            isOpen={isPlayersOpen}
                            onClose={() => setIsPlayersOpen(false)}
                        />

                        {/* Center: drawing canvas + lobby overlay + word selection overlay */}
                        <div className="flex-1 relative flex items-center justify-center min-w-0">

                            {/* Mobile/tablet panel toggles */}
                            <button
                                type="button"
                                onClick={() => setIsPlayersOpen(true)}
                                aria-label="Show players"
                                className="lg:hidden absolute left-1 top-1 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/45"
                            >
                                <Users size={18} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsChatOpen(true)}
                                aria-label="Show chat"
                                className="lg:hidden absolute right-1 top-1 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/45"
                            >
                                <MessageSquare size={18} />
                            </button>

                            <DrawArea roomCode={room.roomCode} canDraw={canDraw} currentTurn={room.currentTurn} />

                            {/* Lobby controls overlay directly over canvas */}
                            {isLobby && (
                                <LobbyBanner isHost={isHost} />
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
                                <GameOver
                                    room={room}
                                    isHost={isHost}
                                    timeLeft={timeLeft}
                                    onReturnToLobby={onReturnToLobby}
                                />
                            )}



                        </div>

                        {/* Right panel: chat */}
                        <ChatArea
                            messages={messages}
                            onSendMessage={onSendMessage}
                            isOpen={isChatOpen}
                            onClose={() => setIsChatOpen(false)}
                        />
                    </div>

                    {/* ================================================== */}
                    {/* Footer: room code / leave room / share & settings  */}
                    {/* ================================================== */}
                    <div
                        className={`border-t border-white/45 m-1 sm:m-2 ${raleway.className} p-2 sm:p-3 w-full sm:w-[90%] lg:w-[80%] self-center flex flex-wrap items-center justify-between gap-x-5 gap-y-3 sm:gap-3`}
                    >
                        {/* Room code + copy icon */}
                        <div className="flex gap-2 sm:gap-4 text-xs sm:text-sm items-center">
                            <p className="hidden lg:block">ROOM CODE:</p>
                            <p className="lg:hidden">CODE:</p>
                            <p>{room.roomCode}</p>
                            <Files
                                className="hover:bg-white/10 transition-all p-1 cursor-pointer w-5 h-5 sm:w-6 sm:h-6"
                            />
                        </div>

                        {/* Leave room button */}
                        <button
                            type="button"
                            onClick={onLeave}
                            className="border py-1.5 px-3 sm:py-2 sm:px-5 lg:py-3 lg:px-8 lg:mr-10 xl:mr-20 2xl:mr-30 text-xs sm:text-sm lg:text-base hover:bg-white/5 transition-all cursor-pointer"
                        >
                            LEAVE ROOM
                        </button>

                        {/* Share / settings icon buttons */}
                        <div className="flex gap-3 sm:gap-3 lg:gap-5 items-center">
                            <button
                                type="button"
                                className="border p-1.5 sm:p-2 hover:bg-white/5 transition-all cursor-pointer"
                            >
                                <Share2 className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                            </button>
                            <button
                                type="button"
                                className="border p-1.5 sm:p-2 hover:bg-white/5 transition-all cursor-pointer"
                            >
                                <Settings className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                            </button>
                        </div>
                    </div>

                    {/* ================================================== */}
                    {/* Debug panel (dev-only, fixed overlay)              */}
                    {/* ================================================== */}
                    {/* {process.env.NODE_ENV === "development" && (
                        <div className={` ${raleway.className} text-xs fixed bottom-4 left-4 z-50 w-80 max-w-[calc(100vw-2rem)] rounded border border-white/30 bg-black/80 p-4 text-white`}>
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
                    )} */}

                    {/* ================================================== */}
                    {/* Error toast                                        */}
                    {/* ================================================== */}
                    {error && (
                        <div className="fixed inset-x-4 bottom-4 sm:inset-x-auto sm:right-6 sm:bottom-6 z-50">
                            <Toast message={error} onClose={onDismissError} />
                        </div>
                    )}

                </div>
            </BlueprintFrame>
        </BlueprintBackground>
    );
};

export default RoomPage;