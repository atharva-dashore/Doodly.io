import { Bagel_Fat_One, Figtree } from "next/font/google";

// Doodly type system (Two Ink).
// Bagel Fat One: chunky lowercase display, printed in blue over a pink layer.
// Figtree: UI and body. Exposed as CSS variables and mapped to Tailwind's
// font-display / font-sans in globals.css.

export const bagelFatOne = Bagel_Fat_One({
    subsets: ["latin"],
    weight: "400",
    variable: "--font-bagel",
    display: "swap",
});

export const figtree = Figtree({
    subsets: ["latin"],
    variable: "--font-figtree",
    display: "swap",
});

export const fontVariables = [bagelFatOne.variable, figtree.variable].join(" ");
