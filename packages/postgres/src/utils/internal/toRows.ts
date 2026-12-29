import type { Row } from "src/types/Row";

/** The rows as plain objects, whatever class a client makes of them. */
export const toRows = (rows: ArrayLike<object>): Row[] =>
  Array.from(rows, (row) => ({ ...row }));
