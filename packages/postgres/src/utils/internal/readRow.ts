import type { StoreRow } from "@priemskiyyy/muse";
import type { Row } from "src/types/Row";
import { readText } from "src/utils/internal/readText";

/** One row of `muse_answers`, as the core reads it. */
export const readRow = (row: Row): StoreRow => ({
  input: readText(row, "input"),
  lease: readText(row, "lease"),
  left: Number.parseInt(readText(row, "left"), 10),
  kept:
    row["value"] === null
      ? null
      : { json: readText(row, "value"), model: readText(row, "model") },
});
