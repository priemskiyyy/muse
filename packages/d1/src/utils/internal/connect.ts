import type { D1 } from "src/types/D1";
import type { Row } from "src/types/Row";

const isRow = (value: unknown): value is Row =>
  typeof value === "object" && value !== null;

export const connect =
  (db: D1) => async (text: string, values: (string | number)[]) => {
    const { results } = await db
      .prepare(text)
      .bind(...values)
      .all();

    return results.filter(isRow);
  };
