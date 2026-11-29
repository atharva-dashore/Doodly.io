/**
 * Lightweight English profanity filter for usernames and chat.
 *
 * Matching is done on a canonical form of each word (accents stripped,
 * lower-cased, common leetspeak undone: "$h1t" → "shit"), so trivial
 * disguises don't slip through.
 *
 * Two lists, because of the "Scunthorpe problem": many short profanities
 * occur inside innocent words — the word bank alone has Peacock, Cucumber,
 * Grapes, Passport, Compass. So:
 *  - BLOCKED_WORDS only match a whole word.
 *  - BLOCKED_ROOTS also match inside a longer word ("xXfuckXx"), and are
 *    limited to roots that essentially never appear in normal words.
 */

const BLOCKED_WORDS = new Set([
    "ass",
    "asshole",
    "assholes",
    "bastard",
    "bastards",
    "bollocks",
    "boner",
    "boob",
    "boobs",
    "cock",
    "cocks",
    "cum",
    "dick",
    "dickhead",
    "dicks",
    "dildo",
    "dyke",
    "fag",
    "fags",
    "hoe",
    "hoes",
    "jizz",
    "kike",
    "nazi",
    "penis",
    "piss",
    "pissed",
    "porn",
    "prick",
    "pussy",
    "rape",
    "raped",
    "rapist",
    "retard",
    "retarded",
    "sex",
    "slut",
    "sluts",
    "spic",
    "tit",
    "tits",
    "titties",
    "tranny",
    "twat",
    "vagina",
    "wank",
    "wanker",
    "chink",
]);

const BLOCKED_ROOTS = ["fuck", "shit", "cunt", "bitch", "nigg", "fagg", "whore", "motherf"];

const LEET: Record<string, string> = {
    "0": "o",
    "1": "i",
    "!": "i",
    "3": "e",
    "4": "a",
    "@": "a",
    "5": "s",
    $: "s",
    "7": "t",
    "8": "b",
    "+": "t",
};

/** Letters, digits and the symbols used as leetspeak letters. */
const WORD_PATTERN = /[A-Za-z0-9@$!+À-ɏ]+/g;

function canonical(word: string): string {
    return word
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[0-9@$!+]/g, (char) => LEET[char] ?? char)
        .replace(/[^a-z]/g, "");
}

/** "fuuuuck" → "fuck"; only collapses runs of 3+, so "ass" stays "ass". */
function collapseRepeats(word: string): string {
    return word.replace(/(.)\1{2,}/g, "$1");
}

export class ProfanityFilter {
    isProfaneWord(word: string): boolean {
        const forms = new Set([canonical(word)]);
        forms.add(collapseRepeats([...forms][0]));

        for (const form of forms) {
            if (!form) continue;
            if (BLOCKED_WORDS.has(form)) return true;
            if (BLOCKED_ROOTS.some((root) => form.includes(root))) return true;
        }

        return false;
    }

    containsProfanity(text: string): boolean {
        if ((text.match(WORD_PATTERN) ?? []).some((word) => this.isProfaneWord(word))) {
            return true;
        }

        // Catch words spelled out one character at a time: "f.u.c.k", "s h i t".
        // Only runs of single characters are joined, so normal words that
        // happen to touch ("Mish Itoh" → "mishitoh") are never glued together.
        return this.singleCharacterRuns(text).some((run) => this.isProfaneWord(run));
    }

    private singleCharacterRuns(text: string): string[] {
        const runs: string[] = [];
        let current = "";

        for (const token of text.split(/[\s._\-*]+/)) {
            if (token.length === 1) {
                current += token;
                continue;
            }

            if (current.length >= 3) runs.push(current);
            current = "";
        }

        if (current.length >= 3) runs.push(current);
        return runs;
    }

    /** Replaces each profane word with asterisks of the same length. */
    mask(text: string): string {
        return text.replace(WORD_PATTERN, (word) =>
            this.isProfaneWord(word) ? "*".repeat(word.length) : word
        );
    }
}

export const profanityFilter = new ProfanityFilter();
