import { parseDuration } from "src/utils/internal/parseDuration";
import { expect, test } from "vitest";

test.each([
  ["1ms", 1],
  ["1.5s", 1_500],
  ["60s", 60_000],
  ["2m", 120_000],
  ["1h", 3_600_000],
  ["24d", 2_073_600_000],
])("%s is %d milliseconds", (duration, milliseconds) => {
  expect(parseDuration(duration)).toBe(milliseconds);
});

test.each([
  "",
  "60",
  "s",
  "-1s",
  "0s",
  "0.1ms",
  "1e9d",
  "25d",
  "1 s",
  "1S",
  "1y",
])("%j is none", (duration) => {
  expect(parseDuration(duration)).toBeNull();
});
