import { createRandom } from "src/testing/internal/createRandom";
import { expect, test } from "vitest";

test.each([0, -7, 1.5, 2_147_483_646, Number.MAX_SAFE_INTEGER])(
  "a seed of %d gives numbers from 0 up to 1",
  (seed) => {
    const { next } = createRandom(seed);

    for (let turn = 0; turn < 100; turn += 1) {
      const number = next();

      expect(number).toBeGreaterThanOrEqual(0);
      expect(number).toBeLessThan(1);
    }
  },
);

test("every item can be picked, and from nothing nothing can", () => {
  const { pick } = createRandom(1);
  const items = ["a", null, "c"];

  const picked = new Set(Array.from({ length: 60 }, () => pick(items)));

  expect(picked).toEqual(new Set(items));
  expect(() => pick([])).toThrow("empty list");
});
