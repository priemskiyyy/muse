import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { createMockModel } from "src/mock/createMockModel";
import { createTape } from "src/testing/createTape";
import { evaluate } from "src/testing/evaluate";
import type { Model } from "src/types/Model";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { expect, test } from "vitest";
import { z } from "zod";

const TOPICS = ["space", "moss", "bees", "snow"];
const examples = TOPICS.map((topic) => ({ topic }));
const most = { usd: 1 };
const SOME: unknown = expect.any(Number);

const SPACE = { topic: "space" };

const toFact = (text: string) => ({ title: "Fact", text });

test("it says how good a prompt is, in numbers", async () => {
  const { muse, writer } = createWorld();

  writer.say(toFact("The moon drifts away."));
  writer.say(toFact("Moss has no roots."));
  writer.say(toFact("A bee can count to four."));
  writer.say({ title: "Snow" });

  const { answers, report, spent } = await evaluate({
    muse,
    prompt: "fact",
    examples,
    measures: {
      short: ({ data }) => data.text.length < 20,
      sure: () => 0.5,
      animal: ({ input }) => {
        if (input.topic !== "bees") {
          return null;
        }

        return true;
      },
      nothing: () => null,
    },
    most,
    atOnce: 1,
  });

  expect(report).toEqual({
    answers: 4,
    done: 0.75,
    // The second model has nothing to say.
    others: { unavailable: 1 },
    scores: { short: 1 / 3, sure: 0.5, animal: 1, nothing: null },
    repeats: 0,
    usd: null,
    took: SOME,
  });
  expect(answers.map(({ input }) => input.topic)).toEqual(TOPICS);
  expect(answers.at(1)).toMatchObject({
    answer: { status: "done", data: toFact("Moss has no roots.") },
    scores: { short: 1, sure: 0.5, animal: null, nothing: null },
  });
  expect(answers.at(-1)?.scores).toEqual({});
  expect(spent).toBeGreaterThan(4 * ONE);
});

test("two reports with the same numbers are the same file", async () => {
  const report = async (acts: ("refused" | "cut off")[]) => {
    const { backup, muse, writer } = createWorld();

    for (const act of acts) {
      writer.fail(act);

      if (act === "refused") {
        backup.fail(act);
      }
    }

    const found = await evaluate({
      muse,
      prompt: "fact",
      examples: examples.slice(0, 2),
      most,
      atOnce: 1,
    });

    return JSON.stringify(found.report.others);
  };

  expect(await report(["refused", "cut off"])).toBe(
    '{"cut off":1,"refused":1}',
  );
  expect(await report(["cut off", "refused"])).toBe(
    '{"cut off":1,"refused":1}',
  );
});

test("it asks some at a time, each as often as you say, and never spends more than you allow", async () => {
  const { muse, writer } = createWorld();
  let running = 0;
  let most = 0;

  const counting: Model = {
    ...writer.model,
    ask: async () => {
      running += 1;
      most = Math.max(most, running);
      await Promise.resolve();
      running -= 1;

      return {
        status: "said",
        value: toFact("Moss"),
        cost: { usd: 0.001, tokens: null },
      };
    },
  };

  const counted = new Muse({
    models: { writer: counting, backup: counting },
    prompts: muse.prompts,
  });

  const all = await evaluate({
    muse: counted,
    prompt: "fact",
    examples,
    times: 5,
    atOnce: 3,
    most: { usd: 1 },
  });

  expect(most).toBe(3);
  expect(all.report).toMatchObject({ answers: 20, done: 1, usd: 0.001 });
  // They all say the same, so only the first one says something new.
  expect(all.report.repeats).toBe(0.95);
  expect(all.spent).toBeCloseTo(0.02);

  const poor = await evaluate({
    muse: counted,
    prompt: "fact",
    examples,
    times: 5,
    most: { usd: 0.01 },
  });

  expect(poor.spent).toBeLessThanOrEqual(0.01);
  expect(poor.report.others["too expensive"]).toBeGreaterThan(9);
});

test("the time is the one of the answer in the middle, so one slow provider says nothing", async () => {
  const times = [10, 900, 20];
  let time = 0;

  const { muse } = createWorld({ now: () => time });

  const slow: Model = {
    price: { in: 1, out: 4 },
    ask: async () => {
      time += times.shift() ?? 0;

      return {
        status: "said",
        value: toFact("Moss"),
        cost: { usd: 0, tokens: null },
      };
    },
  };

  const { report } = await evaluate({
    muse: new Muse({
      models: { ...muse.models, writer: slow },
      prompts: muse.prompts,
      now: () => time,
    }),
    prompt: "fact",
    examples: examples.slice(0, 3),
    most,
    atOnce: 1,
  });

  expect(report.took).toBe(20);
});

test("answers that differ only in a number say the same, and those with other words do not", async () => {
  const { model, say } = createMockModel();

  const muse = new Muse({
    models: { writer: model },
    prompts: {
      moons: prompt({
        input: z.string(),
        output: z.object({ names: z.array(z.string()), count: z.number() }),
        models: ["writer"],
        maxTokens: 100,
        write: (planet) => `The moons of ${planet}`,
      }),
    },
  });

  say({ names: ["Phobos", "Deimos"], count: 2 });
  say({ names: ["Phobos", "Deimos"], count: 3 });
  say({ names: ["Titan", "Rhea"], count: 2 });
  say({ names: ["Io", "Europa"], count: 2 });

  const { report } = await evaluate({
    muse,
    prompt: "moons",
    examples: ["Mars", "Mars", "Saturn", "Jupiter"],
    most,
    atOnce: 1,
  });

  expect(report).toMatchObject({ done: 1, repeats: 0.25 });
});

test("a model may be the judge, and it is paid from the same money", async () => {
  const writer = createMockModel();
  const judge = createMockModel();

  const muse = new Muse({
    models: { writer: writer.model, judge: judge.model },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.string(),
        models: ["writer"],
        maxTokens: 100,
        write: (topic) => `One fact about ${topic}`,
      }),
      grade: prompt({
        input: z.object({ text: z.string() }),
        output: z.object({ score: z.number().min(0).max(1) }),
        models: ["judge"],
        maxTokens: 100,
        write: ({ text }) => `How true is this? ${text}`,
      }),
    },
  });

  writer.say("The moon drifts away.");
  writer.say("Moss is an animal.");
  judge.say({ score: 0.9 });
  judge.fail("refused");

  const { report, spent } = await evaluate({
    muse,
    prompt: "fact",
    examples: ["space", "moss"],
    measures: {
      true: async ({ ask, data }) => {
        const answer = await ask.grade({ text: data });

        // A judge that says nothing has not said "bad".
        if (answer.status !== "done") {
          return null;
        }

        return answer.data.score;
      },
    },
    most,
  });

  expect(report.scores).toEqual({ true: 0.9 });
  expect(report.usd).toBe(ONE);
  expect(spent).toBeCloseTo(4 * ONE);
});

test("with a tape it asks nobody, so a measure can change for free", async () => {
  const { muse, writer } = createWorld();
  const tape = createTape();
  const measures = { short: () => 1 };

  for (const text of TOPICS) {
    writer.say(toFact(text));
  }

  await evaluate({
    muse: tape.record(muse),
    prompt: "fact",
    examples,
    most,
    atOnce: 1,
  });

  const again = await evaluate({
    muse: tape.play(muse),
    prompt: "fact",
    examples,
    measures,
    most,
  });

  expect(again.report).toMatchObject({ done: 1, scores: { short: 1 } });
  expect(writer.asked).toHaveLength(4);
});

test.each<[unknown, string]>([
  [17, "gave 17"],
  [-1, "gave -1"],
  [Number.NaN, "gave NaN"],
  ["good", "gave string"],
  [undefined, "gave undefined"],
])("a measure that gives %s is a mistake", async (score, message) => {
  const { muse, writer } = createWorld();

  writer.say(MOON);

  const measures: { [name: string]: () => number } = { odd: () => 0 };

  Reflect.set(measures, "odd", () => score);

  await expect(
    evaluate({ muse, prompt: "fact", examples: [SPACE], measures, most }),
  ).rejects.toThrow(message);
});

test("a prompt without examples has done nothing, and one that is not there says so", async () => {
  const { muse } = createWorld();

  expect(
    await evaluate({ muse, prompt: "fact", examples: [], most }),
  ).toMatchObject({
    report: { answers: 0, done: 0, repeats: 0, usd: 0, took: 0 },
    spent: 0,
  });
});

test("an example that does not fit is found before anybody is paid", async () => {
  const { muse, writer } = createWorld();

  await expect(
    evaluate({
      muse,
      prompt: "fact",
      examples: [SPACE, { topic: "" }],
      most,
    }),
  ).rejects.toMatchObject({ code: "bad input" });
  expect(writer.asked).toEqual([]);
});

test.each([
  { atOnce: 0 },
  { times: 0 },
  { times: 1.5 },
  { atOnce: Number.NaN },
])("it does not ask nobody and say that all is well: %o", async (how) => {
  const { muse } = createWorld();
  const [[name, count] = []] = Object.entries(how);

  await expect(
    evaluate({ muse, prompt: "fact", examples, most, ...how }),
  ).rejects.toThrow(`\`${name}: ${count}\` is no whole number from 1 on.`);
});
