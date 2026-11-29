import { WORDS } from "../../shared/words";

export interface WordPickOptions {
    /** Words to leave out (already drawn this game). Case-insensitive. */
    exclude?: readonly string[];
    /** Host-supplied words mixed into the pool. */
    customWords?: readonly string[];
    /** Draw only from `customWords`. */
    customOnly?: boolean;
}

export interface WordProvider {
    getRandomWords(count: number, options?: WordPickOptions): string[];
}

function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];

    for (let index = result.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }

    return result;
}

/** Case-insensitive de-duplication that keeps the first spelling seen. */
function uniqueWords(words: readonly string[]): string[] {
    const seen = new Set<string>();

    return words.filter((word) => {
        const key = word.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export class StaticWordProvider implements WordProvider {
    constructor(private readonly words: readonly string[]) {}

    getRandomWords(count: number, options: WordPickOptions = {}): string[] {
        const { exclude = [], customWords = [], customOnly = false } = options;

        const pool = uniqueWords(
            customOnly ? customWords : [...customWords, ...this.words]
        );
        const excluded = new Set(exclude.map((word) => word.toLowerCase()));
        const fresh = pool.filter((word) => !excluded.has(word.toLowerCase()));

        // A long game can use up a small (custom) pool. Repeating a word
        // beats offering the drawer nothing, so fall back to the full pool.
        const candidates = fresh.length >= count ? fresh : pool;

        return shuffle(candidates).slice(0, Math.min(count, candidates.length));
    }
}

export const wordService = new StaticWordProvider(WORDS);
