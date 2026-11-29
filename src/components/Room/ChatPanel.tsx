"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { CHAT_AUDIENCE, CHAT_CONFIG, CHAT_MESSAGE_TYPE, type ChatMessage } from "../../../shared/chat";

/**
 * Chat doubles as the guess box. Messages print in the ink of who can see
 * them: ordinary chat in blue, a correct guess as a purple overlap pill,
 * insider chat (drawer + players who got it) on a purple tint, private
 * close-guess nudges in pink.
 */
type ChatPanelProps = {
    messages: ChatMessage[];
    selfId?: string;
    /** "guess" while still guessing; "insider" for drawer / guessed players mid-turn; "chat" otherwise. */
    mode: "guess" | "insider" | "chat";
    onSend: (message: string) => void;
};

const PLACEHOLDER: Record<ChatPanelProps["mode"], string> = {
    guess: "Type your guess…",
    insider: "Chat with players who got it…",
    chat: "Say something…",
};

export default function ChatPanel({ messages, selfId, mode, onSend }: ChatPanelProps) {
    const [draft, setDraft] = useState("");
    const listRef = useRef<HTMLUListElement>(null);
    const pinnedRef = useRef(true);

    // Follow new messages only while the reader is at the bottom.
    useEffect(() => {
        const list = listRef.current;
        if (list && pinnedRef.current) list.scrollTop = list.scrollHeight;
    }, [messages]);

    const onScroll = () => {
        const list = listRef.current;
        if (list) pinnedRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const text = draft.trim();
        if (!text) return;
        onSend(text);
        setDraft("");
        pinnedRef.current = true;
    };

    return (
        <section
            aria-labelledby="chat-title"
            className="flex h-full min-h-0 flex-col rounded-[22px] bg-panel shadow-[var(--shadow-panel)]"
        >
            <h2 id="chat-title" className="px-4 pb-1 pt-4 font-display text-[26px] leading-none text-blue">
                {mode === "guess" ? "guesses" : "chat"}
            </h2>

            <ul
                ref={listRef}
                onScroll={onScroll}
                aria-live="polite"
                aria-relevant="additions"
                className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-3 text-[15px] leading-snug"
            >
                {messages.length === 0 ? (
                    <li className="text-sm font-medium text-ink-muted">No messages yet. Say hi!</li>
                ) : null}
                {messages.map((message) => (
                    <li key={message.id} className="animate-[line-in_220ms_var(--ease-out-expo)]">
                        <MessageLine message={message} own={message.senderId === selfId} />
                    </li>
                ))}
            </ul>

            <form onSubmit={submit} className="flex gap-2 p-3">
                <label htmlFor="chat-input" className="sr-only-doodly">
                    {mode === "guess" ? "Your guess" : "Message"}
                </label>
                <input
                    id="chat-input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={CHAT_CONFIG.MAX_MESSAGE_LENGTH}
                    autoComplete="off"
                    placeholder={PLACEHOLDER[mode]}
                    className={cn(
                        "h-12 min-w-0 flex-1 rounded-full border-2 bg-blank px-4 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint focus-visible:shadow-[0_0_0_3px_var(--color-blue)]",
                        mode === "insider" ? "border-overlap" : "border-blue"
                    )}
                />
                <button
                    type="submit"
                    aria-label={mode === "guess" ? "Send guess" : "Send message"}
                    className={cn(
                        "grid size-12 shrink-0 cursor-pointer place-items-center rounded-full text-panel transition-transform active:scale-95",
                        mode === "insider" ? "bg-overlap" : "bg-blue"
                    )}
                >
                    <Icon name="send" size={20} strokeWidth={2.6} />
                </button>
            </form>
        </section>
    );
}

function MessageLine({ message, own }: { message: ChatMessage; own: boolean }) {
    if (message.type === CHAT_MESSAGE_TYPE.SYSTEM) {
        // Correct guesses are the overlap moment; joins/leaves stay quiet.
        if (message.message.endsWith("guessed the word!")) {
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-overlap px-3 py-1 text-sm font-extrabold text-panel animate-[overlap-bloom_420ms_var(--ease-out-expo)]">
                    <Icon name="check" size={14} strokeWidth={3} />
                    {message.message}
                </span>
            );
        }
        return <span className="text-[13px] font-bold text-ink-muted">{message.message}</span>;
    }

    if (message.type === CHAT_MESSAGE_TYPE.CLOSE_GUESS) {
        return (
            <span className="block rounded-xl bg-pink-wash px-3 py-1.5 text-sm font-bold text-pink-deep">
                {message.message} Only you see this.
            </span>
        );
    }

    const insider = message.audience === CHAT_AUDIENCE.GUESSED;
    const hidden = message.audience === CHAT_AUDIENCE.PRIVATE;

    return (
        <span
            className={cn("block", insider && "rounded-xl bg-overlap/10 px-3 py-1.5", hidden && "opacity-75")}
        >
            <b
                className={cn(
                    insider ? "text-overlap" : "text-blue",
                    own && "underline decoration-2 underline-offset-2"
                )}
            >
                {message.senderName}
            </b>{" "}
            <span className="text-ink">{message.message}</span>
            {insider ? <span className="ml-1 text-xs font-bold text-overlap">· insiders</span> : null}
        </span>
    );
}
