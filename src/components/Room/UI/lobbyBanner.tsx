import { raleway600 } from '@/lib/fonts'
import React from 'react'

type LobbyBannerProps = {
    isHost: boolean;
};

const lobbyBanner = ({ isHost }: LobbyBannerProps) => {
    if (isHost) return null;

    return (
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center rounded-lg z-20 p-4">
            <p className={`text-base sm:text-lg text-white text-center ${raleway600.className}`}>
                Waiting for Host to start
            </p>
        </div>
    )
}

export default lobbyBanner