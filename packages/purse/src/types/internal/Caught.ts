/** What came of work that may throw, for an account that has to be paid either way. */
export type Caught<Value> =
  { status: "done"; value: Value } | { status: "thrown"; error: unknown };
