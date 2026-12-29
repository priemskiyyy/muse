/** So long that two words seldom fall into the same place. */
const LENGTH = 256;

const toPlace = (word: string) => {
  let sum = 7;

  for (let index = 0; index < word.length; index += 1) {
    sum = (sum * 31 + word.charCodeAt(index)) % 1_000_003;
  }

  return sum % LENGTH;
};

/** A text as a list that counts its words. */
export const createWordVector = (text: string) => {
  const words = Array.from(
    text.toLowerCase().matchAll(/[\p{L}\p{N}]+/gu),
    ([word]) => toPlace(word),
  );

  return Array.from(
    { length: LENGTH },
    (_, place) => words.filter((word) => word === place).length,
  );
};
