import { SCRIPTS } from "src/testing/internal/SCRIPTS";
import { WORDS } from "src/testing/internal/WORDS";

const LISTS = Object.entries(WORDS).map(([language, words]) => ({
  language,
  words: new Set(words.split(" ")),
}));

/** One word may be a name, or stand in two languages. */
const ENOUGH = 2;

const count = (text: string, letters: RegExp) =>
  text.match(letters)?.length ?? 0;

const findScript = (text: string) => {
  const half = count(text, /\p{L}/gu) / 2;

  return SCRIPTS.find(
    ({ letters, sign }) =>
      count(text, letters) > half && (sign === undefined || sign.test(text)),
  );
};

/**
 * The language of a text, such as `en` or `de`, or `null` when the text does not say it. It counts the small words, so it needs a sentence, and not a title.
 *
 * It knows English, German, French, Spanish, Italian, Portuguese, Dutch, Polish and Turkish, and languages with letters of their own: Russian, Ukrainian, Greek, Hebrew, Arabic, Hindi, Thai, Chinese, Japanese and Korean.
 *
 * @example
 * ```ts
 * guessLanguage("The moon drifts away from us."); // "en"
 * guessLanguage("Moon"); // null
 * ```
 */
export const guessLanguage = (text: string) => {
  const script = findScript(text);

  if (script !== undefined) {
    return script.language;
  }

  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];

  const [best, second] = LISTS.map(({ language, words: own }) => ({
    language,
    hits: words.filter((word) => own.has(word)).length,
  })).sort((one, other) => other.hits - one.hits);

  // Two that fit equally well are a guess that nobody should build on.
  if (best === undefined || best.hits < ENOUGH || best.hits === second?.hits) {
    return null;
  }

  return best.language;
};
