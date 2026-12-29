import { is } from "@priemskiyyy/noon";
import type { Row } from "src/types/Row";
import { readText } from "src/utils/internal/readText";

export const readDay = (row: Row, column: string) => {
  const value = readText(row, column);

  if (!is.day(value)) {
    throw new Error(
      `PostgreSQL answered "${value}" for "${column}", and that is no day.`,
    );
  }

  return value;
};
