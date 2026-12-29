/** Fails a law, with a sentence that says what has to be true. */
export function insist(
  isTrue: boolean,
  law: string,
  seen?: unknown,
): asserts isTrue {
  if (isTrue) {
    return;
  }

  throw new Error(
    seen === undefined ? law : `${law} It was ${JSON.stringify(seen)}.`,
  );
}
