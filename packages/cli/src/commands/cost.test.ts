import type { CostLine } from "@priemskiyyy/muse";
import { openShop } from "src/testing/openShop.fixture";
import { expect, test } from "vitest";

const FACT = { prompt: "fact", model: "writer" };

const LINES: CostLine[] = [
  { ...FACT, day: "2026-12-26", attempts: 2, micro: 600, unknown: 0 },
  { ...FACT, day: "2026-12-27", attempts: 3, micro: 900, unknown: 1 },
  {
    prompt: "title",
    model: "backup",
    day: "2026-12-27",
    attempts: 1,
    micro: 2_000_000,
    unknown: 0,
  },
];

test("it adds up the days, and says the dearest prompt first", async () => {
  const asked: number[] = [];

  const { type } = openShop({
    costs: {
      add: async () => {},
      read: async ({ days }) => {
        asked.push(days);

        return LINES;
      },
    },
  });

  expect(await type("cost")).toEqual([
    "title  backup  $2.00    1 attempt",
    "fact   writer  $0.0015  5 attempts  and 1 whose cost nobody knows",
    "$2.0015 in 7d.",
    "ends with 0",
  ]);

  const [json = ""] = await type("cost", "--last", "30d", "--json");

  expect(JSON.parse(json)).toMatchObject({ usd: 2.0015, days: LINES });
  expect(asked).toEqual([7, 30]);
});

test("a Muse that writes down nothing says how to", async () => {
  expect(await openShop({ costs: null }).type("cost")).toEqual([
    "! muse: your Muse writes down no costs. Give it a place for them: new Muse({ ..., costs: store.costs }).",
    "ends with 2",
  ]);
});
