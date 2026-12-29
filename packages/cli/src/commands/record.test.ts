import { createTape } from "@priemskiyyy/muse/testing";
import { openShop } from "src/testing/openShop.fixture";
import { expect, test, vi } from "vitest";

const TAPE = "muse.tape.json";
const MOON = { text: "It drifts away." };
const examples = { fact: [{ topic: "space" }, { topic: "moss" }] };

test("it asks what is not on the tape, and a test hears it without a network", async () => {
  const { files, muse, type, writer } = openShop({ examples });

  writer.say(MOON);
  writer.say(MOON);

  expect(await type("record", "--most", "1")).toEqual([
    "fact: 2 good.",
    "2 new answers for $0.0006. muse.tape.json has 2.",
    "ends with 0",
  ]);
  expect(await type("record", "--most", "1")).toEqual([
    "fact: 2 good.",
    "0 new answers for $0.00. muse.tape.json has 2.",
    "ends with 0",
  ]);
  expect(writer.asked).toHaveLength(2);

  const { ask } = createTape(files.read(TAPE)).play(muse);

  expect(await ask.fact({ topic: "moss" })).toMatchObject({ data: MOON });
  expect(await muse.costs?.read({ days: 2 })).toMatchObject([
    { prompt: "fact", micro: 600 },
  ]);
});

test("a run of the app is on it, too, and one that throws says so", async () => {
  const { type, writer } = openShop({
    runs: {
      writeFact: ({ ask }) => ask.fact({ topic: "bees" }),
      breakAll: () => {
        throw new Error("no such row");
      },
    },
  });

  writer.say(MOON);

  expect(await type("record", "--most", "1")).toEqual([
    "writeFact: 1 good.",
    "breakAll: it threw no such row",
    "1 new answer for $0.0003. muse.tape.json has 1.",
    "ends with 1",
  ]);
});

test("a run cannot spend more, also when it makes a budget of its own", async () => {
  const { type, writer } = openShop({
    runs: {
      writeFact: (muse) => muse.budget({ usd: 5 }).ask.fact({ topic: "bees" }),
    },
  });

  await type("record", "--most", "0.0001");
  expect(writer.asked).toEqual([]);
});

test("whatever says nothing about the prompt is not kept, and it ends with 1", async () => {
  const { type, writer } = openShop({ examples });

  writer.fail("refused");
  writer.fail("too busy");

  expect(await type("record", "--most", "1")).toEqual([
    "fact: 0 good, 1 refused, 1 unavailable.",
    "1 new answer for $0.0003. muse.tape.json has 1.",
    "ends with 1",
  ]);
  expect((await type("record", "--most", "0.0001")).at(-1)).toBe("ends with 1");
});

test("one name asks only for that, and leaves the others alone", async () => {
  const { type, writer } = openShop({
    examples: { ...examples, title: ["a text"] },
  });

  writer.say("Moon", { prompt: "title" });

  expect(await type("record", "title", "--most", "1")).toEqual([
    "title: 1 good.",
    "1 new answer for $0.0003. muse.tape.json has 1.",
    "ends with 0",
  ]);

  writer.say(MOON);
  writer.say(MOON);

  expect((await type("record", "fact", "--most", "1")).at(-2)).toBe(
    "2 new answers for $0.0006. muse.tape.json has 3.",
  );
});

test("--again asks everything again, and --tidy forgets what nobody asks for", async () => {
  const first = openShop({ examples });

  first.writer.say(MOON);
  first.writer.say(MOON);
  await first.type("record", "--most", "1");

  const later = openShop({ examples: { fact: [{ topic: "moss" }] } });
  const old = first.files.read(TAPE);

  later.files.update(TAPE, () => old);
  later.writer.say({ text: "Moss has no roots." });

  expect(await later.type("record", "--again", "--most", "1")).toEqual([
    "fact: 1 good.",
    "1 new answer for $0.0003. muse.tape.json has 2.",
    "ends with 0",
  ]);
  expect(JSON.stringify(later.files.read(TAPE))).toContain("no roots");

  expect(await later.type("record", "--tidy", "--most", "1")).toEqual([
    "fact: 1 good.",
    "0 new answers for $0.00. muse.tape.json has 1.",
    "ends with 0",
  ]);
});

test.each([
  [
    ["record", "fcat"],
    'there are no examples and no run "fcat". There is fact and writeFact.',
  ],
  [
    ["record", "fact", "--tidy", "--most", "1"],
    "--tidy forgets what nobody asks for, so it has to ask everything. Leave the name away.",
  ],
])("%j is refused", async (args, message) => {
  const { type } = openShop({ examples, runs: { writeFact: () => null } });

  expect(await type(...args)).toEqual([`! muse: ${message}`, "ends with 2"]);
});

test("a config with nothing to ask says what is missing", async () => {
  expect(await openShop().type("record", "--most", "1")).toEqual([
    "! muse: the config has no `examples` and no `runs`, so there is nothing to ask.",
    "ends with 2",
  ]);
});

test("a tape that somebody has changed by hand is named, and stays", async () => {
  const { files, type } = openShop({ examples, costs: null });

  files.update(TAPE, () => ({ not: "a tape" }));

  const [said, end] = await type("record", "--most", "1");

  expect(said).toContain("muse.tape.json cannot be read: This is no tape.");
  expect(end).toBe("ends with 2");
  expect(files.read(TAPE)).toEqual({ not: "a tape" });
});

test("a Muse without costs records, too", async () => {
  const { type, writer } = openShop({ examples, costs: null });

  writer.say(MOON);
  writer.say(MOON);

  expect((await type("record", "--most", "1")).at(-1)).toBe("ends with 0");
});

test("what is paid for is on the tape at once", async () => {
  const seen: unknown[] = [];

  const { files, type, writer } = openShop({
    runs: {
      // Somebody presses Ctrl-C between two questions, and this is what is there.
      writeFacts: async ({ ask }) => {
        await ask.fact({ topic: "bees" });
        seen.push(files.read(TAPE));
        await ask.fact({ topic: "moss" });
      },
    },
  });

  writer.say(MOON);
  writer.say(MOON);

  expect((await type("record", "--most", "1"))[0]).toBe("writeFacts: 2 good.");
  expect(seen).toMatchObject([[{ prompt: "fact" }]]);
});

test("two at once keep the answers of both", async () => {
  const other = openShop({ examples });

  other.writer.say(MOON);
  other.writer.say(MOON);
  await other.type("record", "--most", "1");

  const { files, type, writer } = openShop({
    runs: {
      writeFact: ({ ask }) => {
        // The other one was faster.
        files.update(TAPE, () => other.files.read(TAPE));

        return ask.fact({ topic: "bees" });
      },
    },
  });

  writer.say(MOON);

  expect((await type("record", "--most", "1")).at(-2)).toBe(
    "1 new answer for $0.0003. muse.tape.json has 3.",
  );
});

test("a run that handles a bad day has not said everything, so nothing is forgotten", async () => {
  const { files, type, writer } = openShop({
    runs: {
      writeFacts: async ({ ask }) => {
        const first = await ask.fact({ topic: "bees" });

        if (first.status !== "done") {
          return "No fact today";
        }

        const second = await ask.fact({ topic: "moss" });

        return second.status;
      },
    },
  });

  writer.say(MOON);
  writer.say(MOON);
  await type("record", "--most", "1");
  writer.fail("offline");

  expect(await type("record", "--again", "--tidy", "--most", "1")).toEqual([
    "writeFacts: 0 good, 1 unavailable.",
    "--tidy has forgotten nothing, because not everything went well.",
    "0 new answers for $0.00104. muse.tape.json has 2.",
    "ends with 1",
  ]);
  expect(files.read(TAPE)).toHaveLength(2);
});

test("a run that asks somebody else is named, because nobody limits what it spends", async () => {
  const { muse, type, writer } = openShop({
    runs: {
      own: () => muse.ask.fact({ topic: "bees" }),
      nobody: () => null,
    },
  });

  writer.say(MOON);

  expect(await type("record", "--most", "1")).toEqual([
    "own: it asked the Muse of your app, and not the one that it gets. So `--most` was no limit, and the answer is not on the tape.",
    "nobody: it asked nobody. It has to ask the Muse that it gets.",
    "0 new answers for $0.00. muse.tape.json has 0.",
    "ends with 1",
  ]);
});

test("where nobody can write, nobody is asked", async () => {
  const { files, type, writer } = openShop({
    examples: { ...examples, title: ["one"] },
  });

  const update = vi.spyOn(files, "update");

  const stop = () => {
    throw new Error("no space left on device");
  };

  update.mockImplementationOnce(stop);

  const trouble = [
    "! muse: muse.tape.json cannot be written: no space left on device",
    "ends with 2",
  ];

  expect(await type("record", "--most", "1")).toEqual(trouble);
  expect(writer.asked).toEqual([]);

  // It can be written before the first question, and not after it.
  writer.say(MOON);
  writer.say(MOON);
  update.mockImplementationOnce(() => []).mockImplementation(stop);

  expect(await type("record", "--most", "1")).toEqual(trouble);
  expect(writer.asked.map(({ prompt }) => prompt)).toEqual(["fact", "fact"]);
});

test("for a program it says how each of them went", async () => {
  const { type, writer } = openShop({ examples: { title: ["one"] } });

  writer.fail("refused");

  const [json = ""] = await type("record", "--most", "1", "--json");

  expect(JSON.parse(json)).toMatchObject({
    fresh: 1,
    lines: 1,
    notes: [{ name: "title", what: "0 good, 1 unavailable.", isFine: false }],
  });
});

test("--tidy forgets nothing when something went wrong", async () => {
  let isBroken = false;

  const { files, type, writer } = openShop({
    runs: {
      write: ({ ask }) => {
        if (isBroken) {
          throw new Error("no such row");
        }

        return ask.fact({ topic: "bees" });
      },
    },
  });

  writer.say(MOON);
  await type("record", "--most", "1");
  isBroken = true;

  expect(await type("record", "--tidy", "--most", "1")).toEqual([
    "write: it threw no such row",
    "--tidy has forgotten nothing, because not everything went well.",
    "0 new answers for $0.00. muse.tape.json has 1.",
    "ends with 1",
  ]);
  expect(files.read(TAPE)).toHaveLength(1);
});

test("an example that does not fit is a line, and the others are asked", async () => {
  const { type, writer } = openShop({
    examples: {
      fact: [{ topic: "space", long: Number.NaN }],
      title: ["one"],
    },
  });

  writer.say("Moon");

  expect(await type("record", "--most", "1")).toEqual([
    expect.stringMatching(/^fact: it threw Muse: .*long/),
    "title: 1 good.",
    "1 new answer for $0.0003. muse.tape.json has 1.",
    "ends with 1",
  ]);
});
