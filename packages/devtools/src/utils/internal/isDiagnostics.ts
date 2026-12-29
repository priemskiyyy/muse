import type { Diagnostic } from "@priemskiyyy/muse";

const isObject = (value: unknown): value is { [name: string]: unknown } =>
  typeof value === "object" && value !== null;

const isDiagnostic = (value: unknown) =>
  isObject(value) &&
  typeof value["at"] === "number" &&
  typeof value["prompt"] === "string" &&
  typeof value["status"] === "string" &&
  typeof value["took"] === "number" &&
  isObject(value["cost"]) &&
  Array.isArray(value["attempts"]);

/** Whether this came from `watch`, and not from a page that says that nothing is here. */
export const isDiagnostics = (value: unknown): value is Diagnostic[] =>
  Array.isArray(value) && value.every(isDiagnostic);
