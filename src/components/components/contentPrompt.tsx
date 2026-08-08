import React from "react";

type ContentPromptProps = {
    type: "about" | "howToPlay";
};

const ContentPrompt = ({ type }: ContentPromptProps) => {
    const pages = {
        about: (
            <>
                <section>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-wide mb-3 sm:mb-4">
                        About Skribble
                    </h1>

                    <p className="leading-7 sm:leading-8 text-base sm:text-lg">
                        Skribble is a real-time multiplayer drawing and guessing
                        game inspired by the classic party experience. Draw,
                        guess, compete and have fun with friends or jump into
                        public rooms to play with people around the world.
                    </p>
                </section>

                <section>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mt-6 sm:mt-8 mb-3 sm:mb-5">
                        ✨ Features
                    </h2>

                    <ul className="space-y-2 sm:space-y-3 text-sm sm:text-base md:text-lg">
                        <li>🎨 Real-time collaborative drawing</li>
                        <li>💬 Live chat & guessing</li>
                        <li>🏆 Dynamic scoring system</li>
                        <li>👥 Multiplayer private & public rooms</li>
                        <li>⚡ Fast Socket.IO networking</li>
                        <li>🖌️ Live synchronized canvas</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mt-6 sm:mt-8 mb-3 sm:mb-5">
                        🛠 Tech Stack
                    </h2>

                    <div className="flex flex-wrap gap-3">
                        {[
                            "Next.js",
                            "TypeScript",
                            "Socket.IO",
                            "Tailwind CSS",
                        ].map((tech) => (
                            <div
                                key={tech}
                                className="rounded-lg border-2 border-[#173B63] bg-[#FFF8E8] px-4 py-2 font-bold"
                            >
                                {tech}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="border-t-2 border-[#D7C8A2] pt-6 mt-8">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mb-3 sm:mb-4">
                        ❤️ Built With Passion
                    </h2>

                    <p className="leading-7 sm:leading-8 text-base sm:text-lg">
                        Built as a portfolio project to showcase full-stack
                        development, multiplayer architecture, real-time
                        communication and modern web engineering.
                    </p>

                    <p className="mt-4 sm:mt-6 text-lg sm:text-xl font-black">
                        Developed by Atharva
                    </p>
                </section>
            </>
        ),

        howToPlay: (
            <>
                <section>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-wide mb-3 sm:mb-4">
                        How to Play
                    </h1>

                    <p className="leading-7 sm:leading-8 text-base sm:text-lg">
                        The objective is simple: draw the given word when it's
                        your turn and guess other players' drawings as quickly
                        as possible to earn the highest score.
                    </p>
                </section>

                <section>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mt-6 sm:mt-8 mb-3 sm:mb-5">
                        🎮 Game Flow
                    </h2>

                    <ol className="space-y-3 sm:space-y-5 text-sm sm:text-base md:text-lg">
                        <li>
                            <strong>1.</strong> Enter your username and join or
                            create a room.
                        </li>

                        <li>
                            <strong>2.</strong> Every player marks themselves as
                            Ready.
                        </li>

                        <li>
                            <strong>3.</strong> The host starts the game once
                            everyone is ready.
                        </li>

                        <li>
                            <strong>4.</strong> One player becomes the drawer
                            and chooses one of three words.
                        </li>

                        <li>
                            <strong>5.</strong> The drawer illustrates the word
                            on the canvas while everyone else tries to guess it.
                        </li>

                        <li>
                            <strong>6.</strong> Every message sent in chat is
                            treated as a guess.
                        </li>

                        <li>
                            <strong>7.</strong> Correct guesses earn points.
                            Faster guesses earn more points, and the drawer also
                            receives bonus points.
                        </li>

                        <li>
                            <strong>8.</strong> Once everyone has guessed (or
                            the timer expires), the next player's turn begins.
                        </li>

                        <li>
                            <strong>9.</strong> After all rounds finish, the
                            player with the highest score wins.
                        </li>
                    </ol>
                </section>

                <section className="mt-8 border-t-2 border-[#D7C8A2] pt-6">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mb-3 sm:mb-4">
                        💡 Tips
                    </h2>

                    <ul className="space-y-2 sm:space-y-3 text-sm sm:text-base md:text-lg">
                        <li>• Draw simple, clear shapes first.</li>
                        <li>• Avoid writing letters or numbers.</li>
                        <li>• Guess quickly for higher points.</li>
                        <li>• Watch the timer—speed matters.</li>
                        <li>• Have fun and don't overthink it!</li>
                    </ul>
                </section>
            </>
        ),
    };

    return (
        <div className="space-y-4 sm:space-y-6 p-1 sm:p-4 md:p-8 text-[#173B63]">
            {pages[type]}
        </div>
    );
};

export default ContentPrompt;