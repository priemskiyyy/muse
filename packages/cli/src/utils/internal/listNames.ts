/** `fact, cut and day`. */
export const listNames = (names: string[]) => {
  const last = names.at(-1);

  if (last === undefined) {
    return "nothing";
  }

  if (names.length === 1) {
    return last;
  }

  return `${names.slice(0, -1).join(", ")} and ${last}`;
};
