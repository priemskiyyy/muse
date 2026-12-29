import type { EvaluationReport } from "@priemskiyyy/muse/testing";
import { isObject } from "src/utils/internal/isObject";

const isNumber = (value: unknown) => typeof value === "number";
const isNumberOrNull = (value: unknown) => value === null || isNumber(value);

/** Whether this is what `evaluate` says about a prompt, and not something that somebody has changed by hand. */
export const isReport = (value: unknown): value is EvaluationReport =>
  isObject(value) &&
  [value.answers, value.done, value.repeats, value.took].every(isNumber) &&
  isNumberOrNull(value.usd) &&
  isObject(value.others) &&
  Object.values(value.others).every(isNumber) &&
  isObject(value.scores) &&
  Object.values(value.scores).every(isNumberOrNull);
