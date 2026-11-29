import { PublicRoom } from '../../../../shared/room'

type GameOverProps = {
    room: PublicRoom;
    isHost: boolean;
    /** Seconds until the server returns everyone to the lobby. */
    timeLeft: number;
    onReturnToLobby: () => void;
};

const GameOver = ({ room, isHost, timeLeft, onReturnToLobby }: GameOverProps) => {
    const standings = [...room.players].sort((a, b) => b.score - a.score)
    const topScore = standings[0]?.score ?? 0
    // Everyone sharing the top score wins — ties are shown as ties.
    const winners = standings.filter((player) => player.score === topScore)
    const isTie = winners.length > 1

    return (

        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-[#FDF8ED] text-[#173B63] p-4 sm:p-6 rounded-md w-full max-w-[420px] max-h-full overflow-y-auto">
                <h2 className="text-2xl font-bold text-center">
                    Game Over
                </h2>

                <p className="text-center mt-2">
                    {isTie ? "Tie: " : "Winner: "}
                    {winners.map((player) => player.username).join(" & ")}
                </p>

                <div className="mt-6">
                    <div className="flex justify-between border-b pb-2 font-semibold">
                        <span>Player</span>
                        <span>Final Score</span>
                    </div>

                    {standings.map((player) => (
                        <div
                            key={player.id}
                            className="flex justify-between py-2"
                        >
                            <span>{player.username}</span>
                            <span>{player.score}</span>
                        </div>
                    ))}
                </div>

                {isHost ? (
                    <button
                        type="button"
                        onClick={onReturnToLobby}
                        className="mt-6 w-full border border-[#173B63] py-2 hover:bg-[#173B63]/10"
                    >
                        Back to Lobby ({timeLeft}s)
                    </button>
                ) : (
                    <p className="mt-6 text-center text-sm">
                        Returning to lobby in {timeLeft}s…
                    </p>
                )}
            </div>
        </div>
    )
}

export default GameOver
