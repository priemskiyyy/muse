import { toTimer } from "src/utils/internal/toTimer";
import { expect, test } from "vitest";

test.each([
  ["1ms", 1],
  ["1.5s", 1_500],
  ["60s", 60_000],
  ["2m", 120_000],
  ["1h", 3_600_000],
  ["24d", 2_073_600_000],
])("%s is %d milliseconds", (duration, milliseconds) => {
  expect(toTimer(duration)).toBe(milliseconds);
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
  expect(toTimer(duration)).toBeNull();
});

test("a list with a duration in it is none, although its text is one", () => {
  expect(`${["2s"]}`).toBe("2s");
  expect(toTimer(["2s"])).toBeNull();
});
