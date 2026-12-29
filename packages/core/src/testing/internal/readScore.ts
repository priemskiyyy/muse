/** What a measure said, as a number from 0 to 1, or `null`. */
export const readScore = (name: string, said: unknown) => {
  if (said === null) {
    return null;
  }

  if (typeof said === "boolean") {
    return Number(said);
  }

  if (typeof said === "number" && said >= 0 && said <= 1) {
    return said;
  }

  // A number may say itself what is wrong with it. Anything else may be the answer, so only its type is told.
  const kind = typeof said === "number" ? said : typeof said;

  throw new TypeError(
    `The measure "${name}" gave ${kind}. It gives \`true\`, \`false\`, a number from 0 to 1, or \`null\`.`,
  );
};
