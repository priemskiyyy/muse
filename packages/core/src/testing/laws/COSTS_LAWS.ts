import { insist } from "src/testing/internal/insist";
import { isAlike } from "src/testing/internal/isAlike";
import type { CostLine } from "src/types/CostLine";
import type { Costs } from "src/types/Costs";
import type { CostsSuite } from "src/types/CostsSuite";

type Law = (world: {
  berlin: Costs;
  tokyo: Costs;
  key: string;
  write: CostsSuite["write"];
}) => Promise<void>;

const DAY = 24 * 60 * 60 * 1_000;

type Sum = { attempts: number; micro: number; unknown: number };

const ONE: Sum = { attempts: 1, micro: 300, unknown: 0 };

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** What there is for one prompt, by its model. Midnight may come in the middle of a law, so there can be two days. */
const readSums = async (costs: Costs, key: string) => {
  const lines = await costs.read({ days: 2 });
  const own = lines.filter(({ prompt }) => prompt === key);

  const sum = (model: string, count: keyof Sum) =>
    own.reduce(
      (all, line) => all + (line.model === model ? line[count] : 0),
      0,
    );

  return Object.fromEntries(
    own.map(({ model }): [string, Sum] => [
      model,
      {
        attempts: sum(model, "attempts"),
        micro: sum(model, "micro"),
        unknown: sum(model, "unknown"),
      },
    ]),
  );
};

const expectSums = async (
  costs: Costs,
  key: string,
  sums: { [model: string]: Sum },
) => {
  const found = await readSums(costs, key);

  insist(isAlike(found, sums), `There is ${JSON.stringify(sums)}.`, found);
};

/** What has to be true for every place that remembers costs, with two servers that share it. */
export const COSTS_LAWS: { [name: string]: Law } = {
  "what one server adds, another one reads": async ({ berlin, key, tokyo }) => {
    const line = { prompt: key, model: "writer", ...ONE };
    const start = Date.now();

    await berlin.add([line]);

    const lines = await tokyo.read({ days: 1 });
    const own = lines.filter(({ prompt }) => prompt === key);
    const right: CostLine = { ...line, day: toDay(start) };

    insist(
      [toDay(start), toDay(Date.now())].some((day) =>
        isAlike(own, [{ ...line, day }]),
      ),
      `It is \`${JSON.stringify(right)}\`, with the day in UTC.`,
      own,
    );
  },

  "every sum grows, and no other one with it": async ({
    berlin,
    key,
    tokyo,
  }) => {
    await berlin.add([
      { prompt: key, model: "writer", attempts: 2, micro: 500, unknown: 1 },
      { prompt: key, model: "backup", attempts: 1, micro: 7, unknown: 0 },
    ]);
    await tokyo.add([
      { prompt: key, model: "writer", attempts: 1, micro: 250, unknown: 1 },
      { prompt: `${key}:other`, model: "writer", ...ONE },
    ]);

    await expectSums(berlin, key, {
      writer: { attempts: 3, micro: 750, unknown: 2 },
      backup: { attempts: 1, micro: 7, unknown: 0 },
    });
  },

  "many add at once, in any order, and nothing is lost": async ({
    berlin,
    key,
    tokyo,
  }) => {
    const models = Array.from({ length: 8 }, (_, index) => `model ${index}`);
    const lines = models.map((model) => ({ prompt: key, model, ...ONE }));

    await Promise.all(
      Array.from({ length: 40 }, (_, index) => {
        const costs = index % 2 === 0 ? berlin : tokyo;

        // Two that lock the same rows from both ends wait for each other until one of them breaks.
        return costs.add(index % 4 < 2 ? lines : [...lines].reverse());
      }),
    );

    await expectSums(
      tokyo,
      key,
      Object.fromEntries(
        models.map((model) => [
          model,
          { attempts: 40, micro: 12_000, unknown: 0 },
        ]),
      ),
    );
  },

  "a million dollars is no problem": async ({ berlin, key, tokyo }) => {
    const line = { ...ONE, micro: 500_000_000_000 };

    await berlin.add([{ prompt: key, model: "writer", ...line }]);
    await tokyo.add([{ prompt: key, model: "writer", ...line }]);

    await expectSums(berlin, key, {
      writer: { attempts: 2, micro: 1_000_000_000_000, unknown: 0 },
    });
  },

  "any name is a name": async ({ berlin, key }) => {
    const model = `it's "a" model; -- \\ $1 ?1 月`;

    await berlin.add([{ prompt: key, model, ...ONE }]);
    await expectSums(berlin, key, { [model]: ONE });
  },

  "the last days are today and the ones before, and no older ones": async ({
    key,
    tokyo,
    write,
  }) => {
    const age = 5;

    await write({
      prompt: key,
      model: "writer",
      ...ONE,
      day: toDay(Date.now() - age * DAY),
    });

    const count = async (days: number) => {
      const lines = await tokyo.read({ days });

      return lines.filter(({ prompt }) => prompt === key).length;
    };

    // Midnight may come in between, and then it is a day older.
    insist(
      (await count(age + 2)) === 1,
      `What is ${age} days old is one of the last ${age + 2}.`,
    );
    insist(
      (await count(age)) === 0,
      `What is ${age} days old is none of the last ${age}.`,
    );
  },

  "nothing adds nothing": async ({ berlin, key }) => {
    await berlin.add([]);
    await expectSums(berlin, key, {});
  },
};
