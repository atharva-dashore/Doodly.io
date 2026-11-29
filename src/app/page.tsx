"use client";

import { use } from "react";
import Home from "@/components/Home/Home";
import { useEntrySession } from "@/components/Home/useEntrySession";

export default function HomePage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    // A shared room link (/room/CODE) without a seat redirects here as /?room=CODE.
    const sharedRoom = use(searchParams).room;
    const sharedRoomCode = typeof sharedRoom === "string" ? sharedRoom.toUpperCase() : "";
    const entry = useEntrySession();

    return (
        <Home
            onCreateRoom={entry.createRoom}
            onJoinRoom={entry.joinRoom}
            onQuickJoin={entry.quickJoin}
            pending={entry.pending}
            connection={entry.connection}
            initialRoomCode={sharedRoomCode}
            error={entry.error}
            onDismissError={entry.dismissError}
        />
    );
}
