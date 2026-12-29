import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { openShop } from "src/testing/openShop.fixture";
import { config } from "src/utils/config";
import { expect, test } from "vitest";
import { z } from "zod";

const MOON = { text: "It drifts away." };
const FACT = ["ask", "fact", "--topic", "space"];

const QUOTE = ["! writer: $0.001041 at most.", "? Ask, for $0.001041 at most?"];

test("it says the price, waits for a yes, and then asks", async () => {
  const { type, writer } = openShop({ answer: true });

  writer.say(MOON);

  expect(await type(...FACT)).toEqual([
    ...QUOTE,
    "{",
    '  "text": "It drifts away."',
    "}",
    "done, for $0.0003",
    expect.stringMatching(/^ {2}writer {2}said {2}\$0\.0003 {2}\d+ ms$/),
    "ends with 0",
  ]);
  expect(writer.asked).toHaveLength(1);
});

test("without a yes nobody is asked", async () => {
  const { type, writer } = openShop({ answer: false });

  expect(await type(...FACT)).toEqual([
    ...QUOTE,
    "Nobody was asked.",
    "ends with 0",
  ]);
  expect(writer.asked).toEqual([]);
});

test("where nobody sits, it wants to hear what it may cost", async () => {
  const { type, writer } = openShop();

  expect(await type(...FACT)).toEqual([
    ...QUOTE,
    "! muse: nobody is here to say yes. Say what it may cost, in dollars, such as --most 0.01.",
    "ends with 2",
  ]);
  expect(writer.asked).toEqual([]);
});

test("with a limit it asks at once, and never spends more", async () => {
  const { type, writer } = openShop();

  writer.say(MOON);

  const [json = "", end] = await type(...FACT, "--most", "0.01", "--json");

  expect(JSON.parse(json)).toMatchObject({ status: "done", data: MOON });
  expect(end).toBe("ends with 0");

  expect(await type(...FACT, "--most", "0.0001")).toEqual([
    "  because of budget",
    "too expensive, for $0.00",
    "  writer  too expensive, budget  $0.00  0 ms",
    "ends with 1",
  ]);
  expect(writer.asked).toHaveLength(1);
});

test("a model without a price says so", async () => {
  const { type } = openShop({ price: null, answer: false });

  expect(await type("ask", "title", "text")).toEqual([
    "! writer: nobody knows the price.",
    "! backup: nobody knows the price.",
    "? Ask?",
    "Nobody was asked.",
    "ends with 0",
  ]);
});

test("whoever says yes to a price that nobody knows is asked for no limit", async () => {
  const { type, writer } = openShop({ price: null, answer: true });

  writer.say("Moon");
  expect(await type("ask", "title", "text")).toContain("ends with 0");
});

test("it says why there is no answer, and every attempt", async () => {
  const { backup, type, writer } = openShop();
  const title = ["ask", "title", "a text", "--most", "1"];

  writer.say({ wrong: 1 });
  backup.say(2);

  const [issue, ...others] = await type(...title);

  expect(issue).toMatch(/^ {2}\S/);
  expect(others).toEqual([
    "invalid, for $0.0006",
    expect.stringMatching(/^ {2}writer {2}invalid {2}\$0\.0003 {2}\d+ ms$/),
    expect.stringMatching(/^ {2}backup {2}invalid {2}\$0\.0003 {2}\d+ ms$/),
    "ends with 1",
  ]);

  writer.fail("too busy");
  backup.fail("too busy");

  const busy = await type(...title);

  expect(busy[0]).toMatch(/^ {2}too busy, try again in \d/);
  expect(busy[2]).toContain("unavailable, too busy  $0.00");

  writer.fail("refused");
  backup.fail("refused");

  expect((await type(...title)).slice(0, 2)).toEqual([
    "  the model did not want to answer that",
    "refused, for $0.0006",
  ]);

  writer.fail("cut off");

  expect((await type(...title)).slice(0, 2)).toEqual([
    "  `maxTokens` of the prompt is too small for the answer",
    "cut off, for $0.0003",
  ]);
});

test("a text goes to a prompt that takes one, and has its lines", async () => {
  const { type, writer } = openShop();

  writer.say("One\nTwo", { prompt: "title" });

  expect((await type("ask", "title", "42", "--most", "1")).slice(0, 2)).toEqual(
    ["One", "Two"],
  );
  expect(writer.asked[0]?.say).toMatchObject([{ text: "A title for 42" }]);
});

test("a flag has the type of its field, and JSON is for the rest", async () => {
  const { type, writer } = openShop();

  const ask = async (...args: string[]) => {
    writer.say(MOON);

    return (await type("ask", "fact", ...args, "--most", "1")).at(-1);
  };

  // A topic is a text, also when it looks like a number.
  expect(await ask("--topic", "42", "--long", "7")).toBe("ends with 0");
  expect(await ask("--topic=-5", "--tags", '["a","b"]')).toBe("ends with 0");
  expect(await ask('{"topic":"space"}')).toBe("ends with 0");
  expect(writer.asked).toHaveLength(3);
});

test.each([
  [
    ["fcat", "--topic", "x"],
    'there is no prompt "fcat". There is fact, title and day.',
  ],
  [
    ["fact", "--topc", "x"],
    '"fact" has no --topc. It has --topic, --long and --tags.',
  ],
  [
    ["fact", "--topic", "x", "--long", "seven"],
    '"fact" does not take this. long: Invalid input: expected number, received string',
  ],
  [
    ["fact", "a text", "--topic", "x"],
    "a question is one text, or a flag for each field. This one has --topic, and a text.",
  ],
  [
    ["title", "--text", "x"],
    '"title" has no fields that it can name. Write the question behind it, as a text or as JSON: muse ask title "..."',
  ],
  [
    ["day", "--day", "today"],
    '"day" has no fields that it can name. Write the question behind it, as a text or as JSON: muse ask day "..."',
  ],
])("%j is refused before anybody is asked", async (args, message) => {
  const { type, writer } = openShop({ answer: true });

  expect(await type("ask", ...args)).toEqual([
    `! muse: ${message}`,
    "ends with 2",
  ]);
  expect(writer.asked).toEqual([]);
});

test("the yes is for every attempt, and for no more than it said", async () => {
  const { typeWith } = openShop({ answer: true });
  const writer = createMockModel();
  const backup = createMockModel();

  const once = prompt({
    input: z.string(),
    output: z.string().max(5),
    models: ["writer", "backup"],
    maxTokens: 100,
    write: (text) => text,
  });

  const mine = config({
    muse: new Muse({
      models: { writer: writer.model, backup: backup.model },
      prompts: {
        once,
        twice: { ...once, repair: 1 },
        cheap: { ...once, most: { usd: 0.0011 } },
      },
    }),
  });

  writer.say("too long");
  backup.say("too long");

  expect((await typeWith(mine, ["ask", "once", "a text"])).slice(0, 3)).toEqual(
    [
      "! writer: $0.001028 at most.",
      "! backup: $0.001028 at most.",
      "? Ask, for $0.002056 at most?",
    ],
  );
  writer.say("Moon");
  expect((await typeWith(mine, ["ask", "cheap", "a text"]))[2]).toBe(
    "? Ask, for $0.0011 at most?",
  );

  writer.fail("dearer than it said");

  const twice = await typeWith(mine, ["ask", "twice", "a text"]);

  // Whatever the first one took is more than the yes was for, so nobody else is asked.
  expect(twice[2]).toBe("? Ask, for $0.004112 at most?");
  expect(twice.join("\n")).toContain("too expensive, budget");
  expect(writer.asked).toHaveLength(3);
  expect(backup.asked).toHaveLength(1);
});

test("with a `most`, a model without a price is not a part of it", async () => {
  const { type } = openShop({ price: null, answer: false });

  expect(await type(...FACT)).toContain("? Ask, for $0.00 at most?");
});

test("an answer that JSON has no word for is shown, because it is paid for", async () => {
  const { typeWith } = openShop({ answer: true });
  const { model, say } = createMockModel();

  const mine = config({
    muse: new Muse({
      models: { writer: model },
      prompts: {
        count: prompt({
          input: z.string(),
          output: z.object({ stars: z.string().transform(BigInt) }),
          models: ["writer"],
          maxTokens: 100,
          write: (text) => text,
        }),
        nothing: prompt({
          input: z.string(),
          output: z.string().transform(() => undefined),
          models: ["writer"],
          maxTokens: 100,
          write: (text) => text,
        }),
      },
    }),
  });

  say({ stars: "12345678901234567890" });
  expect(await typeWith(mine, ["ask", "count", "the sky"])).toContain(
    '  "stars": "12345678901234567890"',
  );

  say("Moon");
  expect((await typeWith(mine, ["ask", "nothing", "the sky"]))[2]).toBe("null");
});
