import type { Row } from "@priemskiyyy/d1";

export const readText = (row: Row, column: string) => {
  const value = row[column];

  if (typeof value !== "string") {
    throw new Error(`D1 answered ${typeof value} for "${column}".`);
  }

  return value;
};
