/** Every text in a value, in one line. */
export const collectText = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value !== "object" || value === null) {
    return "";
  }

  return Object.values(value)
    .map((one: unknown) => collectText(one))
    .join(" ");
};
