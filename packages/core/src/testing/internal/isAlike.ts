import { toCanonical } from "src/utils/internal/toCanonical";

/** Whether two values are the same as JSON, in whatever order a database gives the fields back. */
export const isAlike = (one: unknown, other: unknown) =>
  toCanonical(one) === toCanonical(other);
