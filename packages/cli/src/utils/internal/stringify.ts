/** JSON has no `bigint`, and nothing for `undefined`. What a model has said is paid for, so it is shown all the same. */
const toPlain = (name: string, value: unknown) => {
  if (typeof value === "bigint") {
    return `${value}`;
  }

  // The name is empty for the whole of it. A field without a value is only left away.
  if (name === "" && value === undefined) {
    return null;
  }

  return value;
};

/** Any answer as JSON, on one line or with this indent. */
export const stringify = (value: unknown, indent = 0) =>
  JSON.stringify(value, toPlain, indent);
