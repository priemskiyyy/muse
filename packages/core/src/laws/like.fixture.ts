import { expect } from "vitest";

/** A text that somebody writes differently tomorrow. */
export const like = (pattern: RegExp | string): unknown => {
  if (typeof pattern === "string") {
    return expect.stringContaining(pattern);
  }

  return expect.stringMatching(pattern);
};
