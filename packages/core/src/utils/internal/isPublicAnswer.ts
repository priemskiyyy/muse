import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import { isFields } from "src/utils/internal/isFields";
import { STATUS_CODES } from "src/utils/internal/STATUS_CODES";

type Fields = { [key: string]: unknown };

const isAgain = (value: unknown) =>
  isFields(value) && typeof value["in"] === "string";

const isIssues = (value: unknown) =>
  Array.isArray(value) &&
  value.every((issue: unknown) => typeof issue === "string");

/** What an answer has beside its status, where a screen would break without it. */
const FIELDS = new Map([
  ["done", (fields: Fields) => "data" in fields],
  ["bad input", ({ issues }: Fields) => isIssues(issues)],
  ["running", ({ again }: Fields) => isAgain(again)],
  ["unavailable", ({ again }: Fields) => isAgain(again)],
]);

/** Whether this came from Muse. A page of a proxy did not, and neither did your own route that also has a `status`. An answer that only a newer server knows is none for this client. */
export const isPublicAnswer = (value: unknown): value is AnyPublicAnswer => {
  if (!isFields(value) || typeof value["status"] !== "string") {
    return false;
  }

  const { status } = value;
  const hasFields = FIELDS.get(status);

  return Object.hasOwn(STATUS_CODES, status) && (hasFields?.(value) ?? true);
};
