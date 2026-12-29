type Script = {
  language: string;
  /** What more than half of the letters have to be. */
  letters: RegExp;
  /** What has to be there once, where several languages share their letters. */
  sign?: RegExp;
};

/** The languages that have letters of their own, by their code. The first one that fits counts. */
export const SCRIPTS: Script[] = [
  {
    language: "ja",
    letters: /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/gu,
    sign: /[\p{sc=Hiragana}\p{sc=Katakana}]/u,
  },
  { language: "zh", letters: /\p{sc=Han}/gu },
  { language: "ko", letters: /\p{sc=Hangul}/gu },
  { language: "uk", letters: /\p{sc=Cyrillic}/gu, sign: /[іїєґ]/iu },
  { language: "ru", letters: /\p{sc=Cyrillic}/gu, sign: /[ыэъё]/iu },
  { language: "el", letters: /\p{sc=Greek}/gu },
  { language: "he", letters: /\p{sc=Hebrew}/gu },
  { language: "ar", letters: /\p{sc=Arabic}/gu },
  { language: "hi", letters: /\p{sc=Devanagari}/gu },
  { language: "th", letters: /\p{sc=Thai}/gu },
];
