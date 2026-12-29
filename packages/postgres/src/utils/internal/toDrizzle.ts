import { sql } from "drizzle-orm";

/** Drizzle numbers the values of a question itself, so each `$1` becomes the value it stands for. */
export const toDrizzle = (text: string, values: (string | number)[]) =>
  sql.join(
    text.split(/(\$\d+)/).map((part) => {
      if (/^\$\d+$/.test(part)) {
        return sql`${values[Number.parseInt(part.slice(1), 10) - 1]}`;
      }

      return sql.raw(part);
    }),
  );
