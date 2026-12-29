import type { Row } from "@priemskiyyy/d1";

export const readNumber = (row: Row, column: string) => {
  const value = row[column];

  if (typeof value !== "number") {
    throw new Error(`D1 answered ${typeof value} for "${column}".`);
  }

  return value;
};
