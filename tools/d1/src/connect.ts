import type { D1 } from "src/types/D1";
import type { Row } from "src/types/Row";
import type { Value } from "src/types/Value";

const isRow = (value: unknown): value is Row =>
  typeof value === "object" && value !== null;

/** For libraries that keep rows in D1. */
export const connect = (db: D1) => {
  const write = (text: string, values: Value[] = []) => {
    if (values.length === 0) {
      return db.prepare(text);
    }

    return db.prepare(text).bind(...values);
  };

  return {
    write,
    ask: async (text: string, values: Value[] = []) => {
      const { results } = await write(text, values).all();

      return results.filter(isRow);
    },
  };
};
