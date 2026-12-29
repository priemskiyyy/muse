import { createMemoryCosts } from "src/mock/createMemoryCosts";
import { testCosts } from "src/testing/testCosts";
import { expect, test } from "vitest";

const DAY = 24 * 60 * 60 * 1_000;
const LINE = { prompt: "fact", model: "writer", micro: 300, unknown: 0 };

let before = 0;

const shared = createMemoryCosts({ now: () => Date.now() - before });

testCosts({
  name: "memory",
  test,
  open: () => shared,
  write: async ({ day, ...line }) => {
    before = Date.now() - Date.parse(day);

    const written = shared.add([line]);

    before = 0;
    await written;
  },
});

test("a day is a day in UTC, and today is one of the last ones", async () => {
  let time = Date.UTC(2026, 11, 27, 23, 59, 59);

  const costs = createMemoryCosts({ now: () => time });

  await costs.add([{ ...LINE, attempts: 1 }]);
  time += 2_000;
  await costs.add([{ ...LINE, attempts: 2 }]);
  await costs.add([{ ...LINE, attempts: 3 }]);

  const yesterday = { ...LINE, day: "2026-12-27", attempts: 1 };
  const today = { ...LINE, day: "2026-12-28", attempts: 5, micro: 600 };

  expect(await costs.read({ days: 1 })).toEqual([today]);
  expect(await costs.read({ days: 2 })).toEqual([yesterday, today]);
  time += 6 * DAY;
  expect(await costs.read({ days: 7 })).toEqual([today]);
  expect(await costs.read({ days: 6 })).toEqual([]);
});
