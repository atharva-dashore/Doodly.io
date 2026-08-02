import { raleway600 } from '@/lib/fonts'
import React from 'react'

const lobbyBanner = ({ onReady, onStart, isHost }) => {
    return (
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center gap-6 rounded-lg z-20">
            <button
                type="button"
                onClick={onReady}
                className={`border-2 border-white bg-black/70 px-8 py-3 text-lg ${raleway600.className} hover:bg-white hover:text-black transition-all cursor-pointer`}
            >
                Ready
            </button>
            {isHost && (
                <button
                    type="button"
                    onClick={onStart}
                    className={`border-2 border-green-400 bg-green-600/80 px-8 py-3 text-lg ${raleway600.className} hover:bg-green-500 transition-all cursor-pointer`}
                >
                    Start Game
                </button>
            )}
        </div>
    )
}

export default lobbyBanner