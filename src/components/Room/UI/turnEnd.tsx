import React from 'react'
import { PublicRoom } from '../../../../shared/room'

type TurnEndProps = {
    room: PublicRoom;
};

const turnEnd = ({ room }: TurnEndProps) => {
    return (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-[#FDF8ED] text-[#173B63] p-4 sm:p-6 rounded-md w-full max-w-[380px] max-h-full overflow-y-auto">
                <h2 className="text-xl font-bold text-center">
                    Turn End
                </h2>

                <p className="text-center mt-3">
                    Word: <strong>{room.currentWord}</strong>
                </p>

                <div className="mt-6">
                    <div className="flex justify-between border-b pb-2 font-semibold">
                        <span>Player</span>
                        <span>Score</span>
                    </div>

                    {[...room.players]
                        .sort((a, b) => (room.turnScores[b.id] ?? 0) - (room.turnScores[a.id] ?? 0))
                        .map((player) => {
                            const gained = room.turnScores[player.id] ?? 0;

                            return (
                                <div
                                    key={player.id}
                                    className="flex justify-between py-2"
                                >
                                    <span>
                                        {player.username}
                                        {player.isDrawer && " (Drawer)"}
                                    </span>

                                    <span>
                                        {player.score}
                                        <span className={gained > 0 ? "ml-2 text-green-700" : "ml-2 opacity-50"}>
                                            +{gained}
                                        </span>
                                    </span>
                                </div>
                            );
                        })}
                </div>
            </div>
        </div>
    )
}

export default turnEnd