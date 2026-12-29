import type { Because } from "src/types/Because";
import { toUnavailable } from "src/utils/toUnavailable";
import { expect, test, vi } from "vitest";

const FREE = { usd: 0, tokens: { in: 0, out: 0 } };
const UNKNOWN = { usd: null, tokens: null };

test.each<[number | null, Because, object]>([
  [429, "too busy", FREE],
  [503, "too busy", FREE],
  [529, "too busy", FREE],
  // It may have written for a while before somebody gave up.
  [408, "too slow", UNKNOWN],
  [504, "too slow", UNKNOWN],
  [500, "broken", UNKNOWN],
  [502, "broken", UNKNOWN],
  // It has written, and its answer broke on the way.
  [200, "broken", UNKNOWN],
  [400, "broken", FREE],
  [401, "broken", FREE],
  [402, "broken", FREE],
  [null, "offline", UNKNOWN],
])("%j is %s", (status, because, cost) => {
  expect(toUnavailable({ status })).toEqual({
    status: "unavailable",
    because,
    again: { in: "30s" },
    ...(status === null ? {} : { code: `${status}` }),
    cost,
  });
});

test("a provider may have a better name for it", () => {
  expect(
    toUnavailable({ status: 400, code: "context_length_exceeded" }).code,
  ).toBe("context_length_exceeded");
  expect(toUnavailable({ status: null, code: "ECONNRESET" }).code).toBe(
    "ECONNRESET",
  );
});

test.each([
  ["7", "7s"],
  ["0.2", "1s"],
  ["0", "0s"],
  ["-5", "0s"],
  ["1e12", "86400s"],
  ["Mon, 28 Dec 2026 12:00:30 GMT", "30s"],
  ["Mon, 28 Dec 2026 11:00:00 GMT", "0s"],
  ["", "30s"],
  ["soon", "30s"],
  [null, "30s"],
])("the header %j means %s", (retryAfter, wait) => {
  vi.useFakeTimers({ now: Date.parse("2026-12-28T12:00:00Z") });

  expect(toUnavailable({ status: 429, retryAfter }).again.in).toBe(wait);

  vi.useRealTimers();
});
