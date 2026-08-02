export { wordService, StaticWordProvider } from "../services/WordService";
export type { WordProvider } from "../services/WordService";

import { wordService } from "../services/WordService";

/** @deprecated Use wordService.getRandomWords() instead. */
export function getRandomWords(count: number): string[] {
    return wordService.getRandomWords(count);
}
