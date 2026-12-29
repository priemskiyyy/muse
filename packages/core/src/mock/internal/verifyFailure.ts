/** Many run their tests without a compiler, and a misspelled failure would be a mock that breaks in another way. */
export const verifyFailure = (how: string, known: string[]) => {
  if (!known.includes(how)) {
    throw new Error(
      `"${how}" is no failure of a mock. There is ${known.join(", ")}.`,
    );
  }
};
