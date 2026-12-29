import { toMiddle } from "src/utils/internal/toMiddle";
import { expect, test } from "vitest";

test("one slow answer does not change it", () => {
  expect(toMiddle([9_000, 100, 200])).toBe(200);
  expect(toMiddle([])).toBe(0);
});
