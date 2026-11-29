"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { raleway, raleway600 } from "@/lib/fonts";
import { Send, X } from "lucide-react";
import { CHAT_AUDIENCE, CHAT_CONFIG, CHAT_MESSAGE_TYPE, ChatMessage } from "../../../../shared/chat";

type ChatAreaProps = {
    messages: ChatMessage[];
    onSendMessage: (message: string) => void;
    isOpen?: boolean;     // Mobile/tablet drawer open state
    onClose?: () => void; // Mobile/tablet drawer close handler
};

const ChatArea = ({ messages, onSendMessage, isOpen = false, onClose }: ChatAreaProps) => {
    const [draft, setDraft] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ block: "end" });
    }, [messages]);

    const sendDraft = () => {
        const trimmed = draft.trim();

        if (!trimmed) {
            return;
        }

        onSendMessage(trimmed);
        setDraft("");
    };

    const body = (
        <>
            <div className="flex flex-col items-center">
                <p className={`${raleway600.className} text-sm lg:text-base xl:text-lg tracking-widest`}>CHAT</p>
                <Image src="/dash3.png" alt="dash" width={60} height={80} className="w-11 lg:w-14 xl:w-16 h-auto" />
                <div className='w-[85%] mt-2 border border-dashed border-white/45'></div>
            </div>

            <div className={`border-0 border-emerald-500 flex flex-col gap-2 lg:gap-3 flex-1 min-h-0 p-2 lg:p-3 overflow-y-auto text-xs lg:text-sm xl:text-base ${raleway.className}`}>
                {messages.map((chat) => {
                    if (chat.type === CHAT_MESSAGE_TYPE.SYSTEM) {
                        return (
                            <div key={chat.id} className="text-center italic text-white/60">
                                {chat.message}
                            </div>
                        );
                    }

                    // Private nudge: only this player sees it.
                    if (chat.type === CHAT_MESSAGE_TYPE.CLOSE_GUESS) {
                        return (
                            <div key={chat.id} className="text-center italic text-amber-300">
                                {chat.message}
                            </div>
                        );
                    }

                    // Only the drawer and players who already guessed can see these.
                    const isInsiderChat = chat.audience === CHAT_AUDIENCE.GUESSED;

                    return (
                        <div key={chat.id} className={isInsiderChat ? "text-lime-300" : undefined}>
                            <span> {chat.senderName} : </span>
                            <span> {chat.message} </span>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            <div className='border-0 border-fuchsia-500 p-1.5 lg:p-2 flex flex-col gap-3 lg:gap-5'>
                <div className='w-full border self-center border-dashed border-white/45'></div>
                <div className='flex items-center justify-between border p-1.5 lg:p-2'>
                    <input
                        type="text"
                        placeholder='type a message...'
                        value={draft}
                        maxLength={CHAT_CONFIG.MAX_MESSAGE_LENGTH}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                sendDraft();
                            }
                        }}
                        className={`w-full text-xs lg:text-sm ${raleway.className} outline-none`}
                    />
                    <Send
                        onClick={sendDraft}
                        className="cursor-pointer shrink-0 ml-2 w-4 h-4 lg:w-5 lg:h-5"
                    />
                </div>
            </div>
        </>
    );

    return (
        <>
            {/* Desktop: static side panel */}
            <aside className='hidden lg:flex w-[200px] xl:w-[260px] 2xl:w-[320px] shrink-0 p-2 lg:p-3 flex-col select-none border min-h-0'>
                {body}
            </aside>

            {/* Mobile / tablet: slide-in drawer */}
            <div
                className={`fixed inset-0 z-[60] lg:hidden transition-opacity duration-300 ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
                aria-hidden={!isOpen}
            >
                <div className="absolute inset-0 bg-black/50" onClick={onClose} />

                <aside
                    className={`absolute right-0 top-0 flex h-full w-[85vw] max-w-[360px] flex-col select-none border-l border-white/20 bg-[#003062] p-3 transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "translate-x-full"}`}
                >
                    <button
                        onClick={onClose}
                        aria-label="Close chat"
                        className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                        <X size={18} />
                    </button>
                    {body}
                </aside>
            </div>
        </>
    )
}

export default ChatArea
