/** The one in the middle, because one slow answer says nothing about the others. */
export const toMiddle = (values: number[]) =>
  [...values].sort((one, other) => one - other)[
    Math.floor(values.length / 2)
  ] ?? 0;
