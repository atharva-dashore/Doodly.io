import { WORDS } from "../../shared/words";

export interface WordProvider {
    getRandomWords(count: number, exclude?: readonly string[]): string[];
}

function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];

    for (let index = result.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }

    return result;
}

export class StaticWordProvider implements WordProvider {
    constructor(private readonly words: readonly string[]) {}

    getRandomWords(count: number, exclude: readonly string[] = []): string[] {
        const excluded = new Set(exclude.map((word) => word.toLowerCase()));
        const available = this.words.filter(
            (word) => !excluded.has(word.toLowerCase())
        );

        if (available.length === 0) {
            return [];
        }

        return shuffle(available).slice(0, Math.min(count, available.length));
    }
}

export const wordService = new StaticWordProvider(WORDS);
