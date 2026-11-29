/**
 * Guess comparison. Both the guess and the word are reduced to bare
 * lowercase letters/digits, so case, accents, spacing and punctuation never
 * decide a guess: "hot dog", "Hotdog" and "HOT-DOG" all match "Hotdog",
 * and "yoyo" matches "Yo-Yo".
 */
export function normalizeGuess(text: string): string {
    return text
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

export function isCorrectGuess(guess: string, word: string): boolean {
    const normalizedGuess = normalizeGuess(guess);
    return normalizedGuess.length > 0 && normalizedGuess === normalizeGuess(word);
}

/**
 * Levenshtein distance, giving up as soon as it must exceed `max`
 * (so a long chat message costs almost nothing to check).
 */
function editDistanceWithin(a: string, b: string, max: number): number {
    if (Math.abs(a.length - b.length) > max) {
        return max + 1;
    }

    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i++) {
        const current = [i];
        let rowMin = i;

        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            current[j] = Math.min(
                previous[j] + 1,
                current[j - 1] + 1,
                previous[j - 1] + cost
            );
            rowMin = Math.min(rowMin, current[j]);
        }

        if (rowMin > max) {
            return max + 1;
        }

        previous = current;
    }

    return previous[b.length];
}

/**
 * "Close" = one typo away for short-to-medium words, two for long ones.
 * Words under 4 letters never count — "cat" vs "bat" isn't a near miss.
 */
export function isCloseGuess(guess: string, word: string): boolean {
    const normalizedGuess = normalizeGuess(guess);
    const normalizedWord = normalizeGuess(word);

    if (normalizedWord.length < 4 || normalizedGuess === normalizedWord) {
        return false;
    }

    const allowed = normalizedWord.length >= 8 ? 2 : 1;

    return editDistanceWithin(normalizedGuess, normalizedWord, allowed) <= allowed;
}
