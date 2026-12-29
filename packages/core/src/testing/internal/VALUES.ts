/** What a model may have said, and what a database likes to change: empty ones, signs that a column does not take, and numbers that are not whole. */
export const VALUES: unknown[] = [
  { title: "Moon", list: [1, 2.5, -0.1, { deep: [null, true] }] },
  { sign: "\u0000 \u2028 \u{1F30D} ' \" \\ %s $1", empty: "", none: null },
  { broken: "\ud800" },
  { __proto__: 1, big: 1e21, small: 1e-9 },
  { long: "x".repeat(100_000) },
  { b: 1, a: 2 },
  "a word",
  "",
  0,
  false,
  null,
  [],
  {},
];
