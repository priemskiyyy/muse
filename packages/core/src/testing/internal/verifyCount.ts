/** With nothing to do every test is green, so a count that means nothing is a mistake. */
export const verifyCount = (name: string, count: number) => {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError(`\`${name}: ${count}\` is no whole number from 1 on.`);
  }
};
