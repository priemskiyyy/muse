import type { Row } from "@priemskiyyy/d1";
import type { StoreRow } from "@priemskiyyy/muse";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

/** One row of `muse_answers`, as the core reads it. */
export const readRow = (row: Row): StoreRow => ({
  input: readText(row, "input"),
  lease: readText(row, "lease"),
  left: readNumber(row, "left"),
  kept:
    row["value"] === null
      ? null
      : { json: readText(row, "value"), model: readText(row, "model") },
});
