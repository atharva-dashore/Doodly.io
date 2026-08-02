"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { raleway, raleway600 } from "@/lib/fonts";
import { Send } from "lucide-react";
import { CHAT_CONFIG, CHAT_MESSAGE_TYPE, ChatMessage } from "../../../../shared/chat";

type ChatAreaProps = {
    messages: ChatMessage[];
    onSendMessage: (message: string) => void;
};

const ChatArea = ({ messages, onSendMessage }: ChatAreaProps) => {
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

    return (
        <aside className='w-[320px] p-3 flex flex-col select-none border min-h-0'>

            <div className="flex flex-col items-center">
                <p className={`${raleway600.className} text-lg tracking-widest`}>CHAT</p>
                <Image src="/dash3.png" alt="dash" width={60} height={80} />
                <div className='w-[85%] mt-2 border border-dashed border-white/45'></div>
            </div>

            <div className={`border-0 border-emerald-500 flex flex-col gap-3 flex-1 min-h-0 p-3 overflow-y-auto ${raleway.className}`}>
                {messages.map((chat) =>
                    chat.type === CHAT_MESSAGE_TYPE.SYSTEM ? (
                        <div key={chat.id} className="text-center italic text-white/60">
                            {chat.message}
                        </div>
                    ) : (
                        <div key={chat.id}>
                            <span> {chat.senderName} : </span>
                            <span> {chat.message} </span>
                        </div>
                    )
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className='border-0 border-fuchsia-500 p-2 flex flex-col gap-5'>
                <div className='w-full border self-center border-dashed border-white/45'></div>
                <div className='flex items-center justify-between border p-2'>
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
                        className={`w-full text-sm ${raleway.className} outline-none`}
                    />
                    <Send
                        onClick={sendDraft}
                        className="cursor-pointer"
                    />
                </div>
            </div>

        </aside>
    )
}

export default ChatArea
