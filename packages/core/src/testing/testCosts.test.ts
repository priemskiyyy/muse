import { createMemoryCosts } from "src/mock/createMemoryCosts";
import { findBrokenLaws } from "src/testing/findBrokenLaws.fixture";
import { testCosts } from "src/testing/testCosts";
import type { Costs } from "src/types/Costs";
import { expect, test } from "vitest";

/** Mistakes that somebody makes who writes down costs. */
const MISTAKES: [string, (costs: Costs) => Partial<Costs>, RegExp][] = [
  [
    "it always gives everything",
    (costs) => ({ read: () => costs.read({ days: 4_000 }) }),
    /no older ones/,
  ],
  [
    "it only knows today",
    (costs) => ({ read: () => costs.read({ days: 1 }) }),
    /the last days are/,
  ],
  [
    "whoever comes at the same moment is lost",
    (costs) => {
      let isBusy = false;

      return {
        add: async (lines) => {
          if (isBusy) {
            return;
          }

          isBusy = true;
          await costs.add(lines);
          isBusy = false;
        },
      };
    },
    /many add at once/,
  ],
  [
    "what nobody knows is not counted",
    (costs) => ({
      add: (lines) => costs.add(lines.map((line) => ({ ...line, unknown: 0 }))),
    }),
    /every sum grows/,
  ],
  [
    "all models are one",
    (costs) => ({
      add: async (lines) => {
        for (const line of lines) {
          await costs.add([{ ...line, model: "writer" }]);
        }
      },
    }),
    /any name is a name/,
  ],
];

test.each(MISTAKES)("it finds costs where %s", async (_, change, law) => {
  let before = 0;

  const costs = createMemoryCosts({ now: () => Date.now() - before });
  const bad = { ...costs, ...change(costs) };

  const broken = await findBrokenLaws((run) =>
    testCosts({
      name: "bad",
      test: run,
      open: () => bad,
      write: async ({ day, ...line }) => {
        before = Date.now() - Date.parse(day);

        const written = costs.add([line]);

        before = 0;
        await written;
      },
    }),
  );

  expect(broken.join("\n")).toMatch(law);
});
