import type { EvaluationChange } from "@priemskiyyy/muse/testing";
import { alignColumns } from "src/utils/internal/alignColumns";
import { formatTime } from "src/utils/internal/formatTime";
import { formatUsd } from "src/utils/internal/formatUsd";

const describe = (what: string, value: number | null) => {
  if (value === null) {
    return "nobody knows";
  }

  if (what === "usd") {
    return formatUsd(value);
  }

  if (what === "took") {
    return formatTime(value);
  }

  return value.toFixed(2);
};

/** A table with the numbers of the last time and of now, or only the ones of now when there was no last time. */
export const describeChanges = (
  changes: EvaluationChange[],
  isFirst: boolean,
) => {
  if (isFirst) {
    return alignColumns(
      changes.map(({ after, what }) => [what, describe(what, after)]),
    );
  }

  return alignColumns([
    ["", "last time", "now", ""],
    ...changes.map(({ after, before, is, what }) => [
      what,
      describe(what, before),
      describe(what, after),
      is,
    ]),
  ]);
};
