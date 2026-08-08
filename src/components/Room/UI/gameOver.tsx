import React from 'react'
import { PublicRoom } from '../../../../shared/room'

type GameOverProps = {
    room: PublicRoom;
};

const gameOver = ({ room }: GameOverProps) => {
    return (

        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-4">
            <div className="text-black p-4 sm:p-6 rounded-md w-full max-w-[420px] max-h-full overflow-y-auto">
                <h2 className="text-2xl font-bold text-center">
                    Game Over
                </h2>

                <p className="text-center mt-2">
                    Winner: {room.players[0]?.username}
                </p>

                <div className="mt-6">
                    <div className="flex justify-between border-b pb-2 font-semibold">
                        <span>Player</span>
                        <span>Final Score</span>
                    </div>

                    {[...room.players]
                        .sort((a, b) => b.score - a.score)
                        .map((player) => (
                            <div
                                key={player.id}
                                className="flex justify-between py-2"
                            >
                                <span>{player.username}</span>
                                <span>{player.score}</span>
                            </div>
                        ))}
                </div>

                <button className="mt-6 w-full border bg-white/55 py-2">
                    Back to Lobby
                </button>
            </div>
        </div>
    )
}

export default gameOver