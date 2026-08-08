import { Bungee, Raleway, Jersey_25, Oswald } from "next/font/google";

export const bungee = Bungee({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-bungee",
});

export const raleway = Raleway({
  subsets: ["latin"],
  weight: ["500"],
})

export const raleway600 = Raleway({
  subsets: ["latin"],
  weight: ["600"],
})

export const jersey25 = Jersey_25({
  subsets: ["latin"],
  weight: ["400"],
})

export const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500"]
})
