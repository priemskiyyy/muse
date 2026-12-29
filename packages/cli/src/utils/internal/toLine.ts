const LONGEST = 200;

/** The first line of a reason. */
export const toLine = (text: string) => {
  const [line = ""] = text.trim().split("\n");

  if (line.length <= LONGEST) {
    return line;
  }

  return `${line.slice(0, LONGEST)}...`;
};
