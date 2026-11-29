"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { cn } from "@/lib/cn";
import { inviteLink, useCopy } from "@/lib/useCopy";
import { useSecondsLeft } from "@/lib/useSecondsLeft";
import type { ChatMessage } from "../../../shared/chat";
import { GAME_STATE, isGameInProgress } from "../../../shared/gameState";
import type { PublicRoom } from "../../../shared/room";
import ChatPanel from "./ChatPanel";
import DrawingBoard from "./DrawingBoard";
import LobbyPanel from "./LobbyPanel";
import { ChoosingWait, GameOver, TurnEnd, WordChoice } from "./Overlays";
import PlayerList from "./PlayerList";
import RoomHeader from "./RoomHeader";
import { useGameSounds } from "./useGameSounds";
import type { RoomActions } from "./types";

type RoomScreenProps = {
    room: PublicRoom;
    selfId?: string;
    messages: ChatMessage[];
    actions: RoomActions;
    error: string | null;
    onDismissError: () => void;
};

export default function RoomScreen({
    room,
    selfId,
    messages,
    actions,
    error,
    onDismissError,
}: RoomScreenProps) {
    const [mobileTab, setMobileTab] = useState<"chat" | "players">("chat");
    const seconds = useSecondsLeft(room.phaseEndsAt);
    useGameSounds(room, messages, selfId, seconds);

    const isHost = selfId === room.hostId;
    const isDrawer = selfId !== undefined && selfId === room.currentDrawerId;
    const hasGuessed = selfId !== undefined && room.guessedPlayerIds.includes(selfId);
    const drawerName =
        room.players.find((player) => player.id === room.currentDrawerId)?.username ?? "The drawer";
    const state = room.gameState;
    const drawing = state === GAME_STATE.DRAWING;

    const chatMode = drawing && (isDrawer || hasGuessed) ? "insider" : drawing ? "guess" : "chat";
    const guessedCount = room.guessedPlayerIds.length;
    const guesserCount = Math.max(0, room.players.length - 1);

    const boardStatus = drawing
        ? isDrawer
            ? null
            : hasGuessed
              ? `You got it! ${guessedCount} of ${guesserCount} have guessed.`
              : `${drawerName} is drawing — guess in the chat.`
        : null;

    return (
        <div className="halftone min-h-dvh font-sans text-ink">
            <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-3 pb-5 pt-4 sm:px-6 lg:gap-5 lg:px-8">
                <RoomHeader
                    room={room}
                    isDrawer={isDrawer}
                    hasGuessed={hasGuessed}
                    secondsLeft={seconds}
                    drawerName={drawerName}
                />

                <div className="grid gap-4 lg:h-[calc(100dvh-178px)] lg:min-h-[560px] lg:grid-cols-[260px_minmax(0,1fr)_320px] lg:gap-5">
                    <div className="hidden min-h-0 lg:flex lg:flex-col">
                        <PlayerList
                            room={room}
                            selfId={selfId}
                            isHost={isHost}
                            onKick={actions.kick}
                            onVoteKick={actions.voteKick}
                        />
                    </div>

                    <main className="min-w-0 lg:overflow-y-auto">
                        {state === GAME_STATE.LOBBY ? (
                            <LobbyPanel
                                room={room}
                                selfId={selfId}
                                isHost={isHost}
                                onToggleReady={actions.toggleReady}
                                onStart={actions.startGame}
                                onUpdateSettings={actions.updateSettings}
                            />
                        ) : (
                            <DrawingBoard
                                roomCode={room.roomCode}
                                canDraw={isDrawer && drawing}
                                turnKey={room.currentTurn}
                                status={boardStatus}
                            >
                                {state === GAME_STATE.WORD_SELECTION &&
                                isDrawer &&
                                room.wordOptions?.length ? (
                                    <WordChoice
                                        options={room.wordOptions}
                                        seconds={seconds}
                                        onPick={actions.selectWord}
                                    />
                                ) : null}
                                {state === GAME_STATE.WORD_SELECTION && !isDrawer ? (
                                    <ChoosingWait drawerName={drawerName} />
                                ) : null}
                                {state === GAME_STATE.TURN_END ? (
                                    <TurnEnd room={room} drawerName={drawerName} />
                                ) : null}
                                {state === GAME_STATE.GAME_OVER ? (
                                    <GameOver
                                        room={room}
                                        isHost={isHost}
                                        seconds={seconds}
                                        onReturnToLobby={actions.returnToLobby}
                                    />
                                ) : null}
                            </DrawingBoard>
                        )}
                    </main>

                    {/* Phones: one tabbed panel under the canvas. Desktop: chat column. */}
                    <div className="flex min-h-0 flex-col gap-3">
                        <div role="tablist" aria-label="Room panels" className="flex gap-2 lg:hidden">
                            {(["chat", "players"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    role="tab"
                                    aria-selected={mobileTab === tab}
                                    onClick={() => setMobileTab(tab)}
                                    className={cn(
                                        "h-11 flex-1 cursor-pointer rounded-full text-[15px] font-extrabold capitalize transition-colors",
                                        mobileTab === tab ? "bg-blue text-panel" : "bg-panel text-blue"
                                    )}
                                >
                                    {tab === "players" ? `Players ${room.players.length}` : "Chat"}
                                </button>
                            ))}
                        </div>
                        <div
                            className={cn(
                                "min-h-0 flex-1 lg:hidden",
                                mobileTab === "players" ? "flex flex-col" : "hidden"
                            )}
                        >
                            <PlayerList
                                room={room}
                                selfId={selfId}
                                isHost={isHost}
                                onKick={actions.kick}
                                onVoteKick={actions.voteKick}
                            />
                        </div>
                        <div
                            className={cn(
                                "h-[420px] min-h-0 flex-col lg:flex lg:h-auto lg:flex-1",
                                mobileTab === "chat" ? "flex" : "hidden"
                            )}
                        >
                            <ChatPanel
                                messages={messages}
                                selfId={selfId}
                                mode={chatMode}
                                onSend={actions.sendMessage}
                            />
                        </div>
                    </div>
                </div>

                <RoomFooter room={room} onLeave={actions.leave} />
            </div>

            <Notice message={error} onClose={onDismissError} />
        </div>
    );
}

function RoomFooter({ room, onLeave }: { room: PublicRoom; onLeave: () => void }) {
    const [copied, copy] = useCopy();
    const [confirmLeave, setConfirmLeave] = useState(false);
    const midGame = isGameInProgress(room.gameState);

    return (
        <footer className="flex flex-wrap items-center justify-between gap-3 text-[15px] font-bold">
            <div className="flex flex-wrap items-center gap-3">
                <span className="text-ink-muted">
                    Room <span className="tracking-[0.14em] text-ink">{room.roomCode}</span>
                </span>
                <span className="rounded-full bg-blue-mist px-2.5 py-0.5 text-xs font-extrabold text-ink">
                    {room.isPrivate ? "Private" : "Public"}
                </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => copy(inviteLink(room.roomCode))}>
                    <Icon name="link" size={17} />
                    {copied ? "Link copied!" : "Copy invite link"}
                </Button>
                {confirmLeave ? (
                    <>
                        <span className="text-ink">Leave mid-game? Your score is lost.</span>
                        <Button size="sm" variant="danger" onClick={onLeave}>
                            Leave
                        </Button>
                        <Button size="sm" variant="quiet" onClick={() => setConfirmLeave(false)}>
                            Stay
                        </Button>
                    </>
                ) : (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => (midGame ? setConfirmLeave(true) : onLeave())}
                    >
                        <Icon name="leave" size={17} />
                        Leave
                    </Button>
                )}
            </div>
        </footer>
    );
}
