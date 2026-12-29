import { openShop } from "src/testing/openShop.fixture";
import { expect, test } from "vitest";

const REPORTS = "muse.eval.json";
const examples = { fact: [{ topic: "space" }, { topic: "moss" }] };

const measures = {
  fact: {
    short: ({ data }: { data: { text: string } }) => data.text.length < 20,
    sure: () => null,
  },
};

const [MOON, MOSS] = [
  { text: "It drifts away." },
  { text: "Moss has no roots, and it is old." },
];

/** What another command has written meanwhile. */
const OTHER = {
  answers: 3,
  done: 1,
  others: {},
  scores: {},
  repeats: 0,
  usd: null,
  took: 1,
};

const EVAL = ["eval", "--most", "1", "--at-once", "1"];

test("the first time it says how good a prompt is, and keeps that", async () => {
  const { disk, type, writer } = openShop({ examples, measures });

  writer.say(MOON);
  writer.say(MOSS);

  expect(await type(...EVAL)).toEqual([
    "fact: 2 good, for $0.0006.",
    "  done     1.00",
    "  short    0.50",
    "  sure     nobody knows",
    "  repeats  0.00",
    "  usd      $0.0003",
    expect.stringMatching(/^ {2}took {5}\d+ ms$/),
    "The next ones are compared with these: muse.eval.json has fact.",
    "ends with 0",
  ]);

  // It stands in a repository, so no answer is in it.
  expect(disk.get(REPORTS)).not.toMatch(/moon|moss|drifts/i);
});

test("later it says what is worse, and ends with 1", async () => {
  const { files, type, writer } = openShop({ examples, measures });

  writer.say(MOON);
  writer.say(MOON);
  await type(...EVAL);

  const first = files.read(REPORTS);

  writer.say(MOON);
  writer.say(MOSS);

  const lines = await type(...EVAL, "--show");

  expect(lines).toContain("           last time     now");
  expect(lines).toContain("  short    1.00          0.50          worse");
  expect(lines).toContain("  sure     nobody knows  nobody knows  unknown");
  expect(lines).toContain("  repeats  0.50          0.00          better");
  expect(lines.slice(-3)).toEqual([
    '  short 0.00: {"topic":"moss"}',
    '    {"text":"Moss has no roots, and it is old."}',
    "ends with 1",
  ]);
  // Only somebody who says so makes the worse one the new measure.
  expect(files.read(REPORTS)).toEqual(first);

  writer.say(MOON);
  writer.say(MOSS);
  expect((await type(...EVAL, "--keep")).at(-1)).toBe("ends with 1");

  writer.say(MOON);
  writer.say(MOSS);
  expect((await type(...EVAL)).at(-1)).toBe("ends with 0");
});

test("a slow provider is said, and is no reason to end with 1", async () => {
  const { files, type, writer } = openShop({ examples });

  writer.say(MOON);
  writer.say(MOSS);
  await type(...EVAL);

  const [slow] = [{ after: "160ms" }] satisfies { after: "160ms" }[];

  writer.say(MOON, slow);
  writer.say(MOSS, slow);

  const lines = await type(...EVAL);

  expect(lines.join("\n")).toMatch(/took .* worse/);
  expect(lines.at(-1)).toBe("ends with 0");
  expect(files.read(REPORTS)).toMatchObject({ fact: { answers: 2 } });
});

test("several prompts share one limit, and what is not good is named", async () => {
  const { backup, type, writer } = openShop({
    examples: { title: ["one", "two"], ...examples },
  });

  writer.say("Moon", { prompt: "title" });
  writer.fail("refused", { prompt: "title" });
  backup.fail("refused", { prompt: "title" });
  writer.say(MOON, { prompt: "fact" });

  const lines = await type(
    "eval",
    "--most",
    "0.0018",
    "--at-once",
    "1",
    "--show",
  );

  expect(lines).toContain('  refused: "two"');
  expect(lines).toContain("fact: 0 good, 2 too expensive, for $0.00.");
  expect(lines).toContain('  too expensive: {"topic":"moss"}');
});

test("the tape answers for free", async () => {
  const { files, type, writer } = openShop({
    examples,
    measures,
    price: null,
  });

  // Nothing was good, so there is nothing to compare the next ones with.
  expect((await type("eval", "--tape", "--keep")).slice(-2)).toEqual([
    "2 answers missing on the tape. `muse record` asks for what is not there.",
    "ends with 1",
  ]);
  expect(files.read(REPORTS)).toBeNull();

  // Nobody knows the price, so nobody can record it with a limit. A tape from another machine has it.
  const other = openShop({ examples, measures });

  other.writer.say(MOON);
  other.writer.say(MOSS);
  await other.type("record", "--most", "1");

  const [said, ...lines] = await other.type("eval", "fact", "--tape", "--show");

  expect(said).toBe("fact: 2 good, from the tape.");
  // Both were asked at once, so nobody knows which topic got which fact.
  expect(lines).toContainEqual(
    expect.stringMatching(/^ {2}short 0\.00: \{"topic":"(?:moss|space)"\}$/),
  );
  expect(writer.asked).toEqual([]);
  expect(other.writer.asked).toHaveLength(2);
});

test("for a program it says everything", async () => {
  const { type, writer } = openShop({ examples: { fact: [{ topic: "a" }] } });

  writer.say(MOON);
  writer.say(MOON);

  const [json = ""] = await type(...EVAL, "--times", "2", "--json");

  expect(JSON.parse(json)).toMatchObject({
    prompts: {
      fact: {
        report: { answers: 2, done: 1 },
        answers: [{ input: { topic: "a" }, answer: { data: MOON } }, {}],
        changes: [{ what: "done", is: "same" }, {}, {}, {}],
      },
    },
    kept: ["fact"],
    trouble: null,
  });
});

test("nothing to ask, and nothing with this name", async () => {
  expect(await openShop().type("eval")).toEqual([
    "! muse: the config has no `examples`, so there is nothing to ask.",
    "ends with 2",
  ]);
  expect(await openShop().type("eval", "title")).toEqual([
    '! muse: there is no list of examples for "title". There is nothing.',
    "ends with 2",
  ]);
  expect(await openShop({ examples }).type("eval", "title")).toEqual([
    '! muse: there is no list of examples for "title". There is fact.',
    "ends with 2",
  ]);
});

test.each([
  [{ fact: 1 }],
  [{ fact: { answers: 1 } }],
  [{ fact: { answers: 1, done: 1, repeats: 0, took: 1, usd: "1" } }],
])("a file that says %j is refused, and stays", async (reports) => {
  const { files, type } = openShop({ examples });

  files.update(REPORTS, () => reports);

  expect(await type(...EVAL)).toEqual([
    '! muse: muse.eval.json cannot be read: "fact" is no report of `muse eval`.',
    "ends with 2",
  ]);
  expect(files.read(REPORTS)).toEqual(reports);
});

test("a file that is something else is refused, and an empty one is a first time", async () => {
  const { files, type, writer } = openShop({ examples });

  files.update(REPORTS, () => 1);
  expect(await type(...EVAL)).toEqual([
    "! muse: muse.eval.json cannot be read: it has no reports of `muse eval`.",
    "ends with 2",
  ]);

  files.update(REPORTS, () => ({}));
  writer.say(MOON);
  writer.say(MOSS);

  expect((await type(...EVAL)).at(-2)).toContain("has fact");
});

test("a prompt that cannot be asked is a line, and the numbers of the others stay", async () => {
  const { files, type, writer } = openShop({
    examples: { ...examples, title: ["one"], day: [{ day: new Date(0) }] },
    measures: {
      title: {
        broken: () => {
          throw new Error("no such list");
        },
      },
    },
  });

  writer.say(MOON, { prompt: "fact" });
  writer.say(MOSS, { prompt: "fact" });
  writer.say("Moon", { prompt: "title" });

  const lines = await type(...EVAL);

  // Nobody knows what the title has cost, so nobody is asked for the day.
  expect(writer.asked).toHaveLength(3);

  expect(lines[0]).toBe("fact: 2 good, for $0.0006.");
  expect(lines.slice(-3)).toEqual([
    "title: it threw no such list",
    "The next ones are compared with these: muse.eval.json has fact.",
    "ends with 1",
  ]);
  expect(files.read(REPORTS)).toMatchObject({ fact: { done: 1 } });
  expect(files.read(REPORTS)).not.toHaveProperty("title");
});

test("a tape says the same every time, so it is asked once", async () => {
  expect(
    await openShop({ examples }).type("eval", "--tape", "--times", "2"),
  ).toEqual([
    "! muse: the tape gives the same answer every time, so --times says nothing there. Leave one of them away.",
    "ends with 2",
  ]);
});

test("the numbers of a prompt are kept before the next one is asked", async () => {
  const seen: unknown[] = [];

  const { files, type, writer } = openShop({
    examples: { ...examples, title: ["one"] },
    measures: {
      title: {
        // Somebody presses Ctrl-C now, and this is what is there.
        stop: () => {
          seen.push(files.read(REPORTS));
          throw new Error("stopped");
        },
      },
    },
  });

  writer.say(MOON, { prompt: "fact" });
  writer.say(MOSS, { prompt: "fact" });
  writer.say("Moon", { prompt: "title" });

  const [json = ""] = await type(...EVAL, "--json");

  expect(seen).toMatchObject([{ fact: { done: 1 } }]);
  expect(JSON.parse(json)).toMatchObject({
    kept: ["fact"],
    trouble: "title: it threw stopped",
  });
});

test("numbers with answers missing are nothing to compare with", async () => {
  const { files, type, writer } = openShop({ examples });

  writer.say(MOON);
  writer.fail("too busy");

  expect((await type(...EVAL, "--keep")).slice(-2)).toEqual([
    "1 answer missing, because no model gave one. Numbers without them are not kept.",
    "ends with 1",
  ]);
  expect(files.read(REPORTS)).toBeNull();
});

test("two at once keep the numbers of both", async () => {
  const { files, type, writer } = openShop({
    examples: { fact: [{ topic: "space" }] },
    measures: {
      fact: {
        other: ({ data }: { data: { text: string } }) => {
          files.update(REPORTS, () => ({ title: OTHER }));

          return data.text.length > 0;
        },
      },
    },
  });

  writer.say(MOON);
  await type(...EVAL);

  expect(files.read(REPORTS)).toMatchObject({
    fact: { answers: 1 },
    title: { answers: 3 },
  });
});
