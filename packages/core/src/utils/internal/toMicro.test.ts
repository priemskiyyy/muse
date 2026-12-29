import { toLimit } from "src/utils/internal/toLimit";
import { toMicro } from "src/utils/internal/toMicro";
import { expect, test } from "vitest";

test.each([
  [0, 0],
  [0.0003, 300],
  [0.0003000001, 301],
  [0.1 + 0.2, 300_000],
  [0.0000000001, 1],
])("%d dollars cost %d millionths, and never less", (usd, micro) => {
  expect(toMicro(usd)).toBe(micro);
});

test.each([
  [0, 0],
  [0.0003, 300],
  [0.0003009, 300],
  [0.29, 290_000],
  // 15699.999999999998 for a computer.
  [0.0157, 15_700],
  [NaN, null],
  [-0.01, null],
  [Infinity, null],
])("a limit of %d dollars is %s millionths, and never more", (usd, micro) => {
  expect(toLimit(usd)).toBe(micro);
});
