import { createWorld } from "src/laws/createWorld.fixture";
import { createGate } from "src/laws/createGate.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMockModel } from "src/mock/createMockModel";
import type { Failure } from "src/types/Failure";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { expect, test, vi } from "vitest";
import { z } from "zod";

const question = {
  prompt: "fact",
  say: [],
  json: {},
  maxTokens: 1,
  signal: new AbortController().signal,
};

test.each<[Failure, object]>([
  ["invalid", { status: "said" }],
  ["garbled", { status: "garbled", cost: { usd: 0.0003 } }],
  ["refused", { status: "refused" }],
  ["cut off", { status: "cut off" }],
  ["too busy", { because: "too busy", again: { in: "60s" }, cost: { usd: 0 } }],
  ["offline", { because: "offline", cost: { usd: null } }],
  ["broken", { because: "broken", cost: { usd: null } }],
  ["dearer than it said", { cost: { usd: 1_000 } }],
])("it can be %s", async (how, said) => {
  const { fail, model } = createMockModel();

  fail(how);

  expect(await model.ask(question)).toMatchObject(said);
});

test("what does not fit does not fit a prompt either whose fields may all be missing", async () => {
  const { fail, model } = createMockModel();

  const muse = new Muse({
    models: { writer: model },
    prompts: {
      person: prompt({
        input: z.string(),
        output: z.object({
          name: z.string().optional(),
          mail: z.string().optional(),
        }),
        models: ["writer"],
        maxTokens: 100,
        write: (text) => text,
      }),
    },
  });

  fail("invalid");

  expect((await muse.ask.person("Somebody was here")).status).toBe("invalid");
});

test("with nothing left to say it breaks", async () => {
  const { left, model, say } = createMockModel();

  say(MOON, { prompt: "poem" });

  await expect(model.ask(question)).rejects.toThrow("nothing left to say");
  expect(left()).toBe(1);
});

test("a failure that is not there is refused at once, also without a compiler", () => {
  const { fail, left } = createMockModel();

  // As a test does that nobody has compiled.
  const run = () => {
    Reflect.apply(fail, null, ["too slow"]);
  };

  expect(run).toThrow(
    '"too slow" is no failure of a mock. There is invalid, garbled, refused, cut off, too busy, offline, broken, wrong tool, silent, throws, dearer than it said.',
  );
  expect(left()).toBe(0);
});

test("an answer may depend on the question", async () => {
  const { model, say } = createMockModel();

  say(({ prompt, maxTokens }) => ({ prompt, maxTokens }));

  expect(await model.ask(question)).toMatchObject({
    status: "said",
    value: { prompt: "fact", maxTokens: 1 },
  });
});

test("it writes one field after the other, and a text in two steps", async () => {
  const { muse, writer } = createWorld();
  const seen: unknown[] = [];

  writer.say(MOON);
  await writer.model.ask({ ...question, partial: (one) => seen.push(one) });
  writer.say({ isTrue: true, sign: "\u{1F319}", signs: "\u{1F319}\u{1F319}" });
  await writer.model.ask({ ...question, partial: (one) => seen.push(one) });
  writer.say("a word");
  await writer.model.ask({ ...question, partial: (one) => seen.push(one) });

  expect(seen).toEqual([
    { title: "Mo" },
    { title: "Moon" },
    { title: "Moon", text: "It drift" },
    MOON,
    { isTrue: true },
    { isTrue: true, sign: "\u{1F319}" },
    // Never half of a sign.
    { isTrue: true, sign: "\u{1F319}", signs: "\u{1F319}" },
    { isTrue: true, sign: "\u{1F319}", signs: "\u{1F319}\u{1F319}" },
  ]);
  expect(muse.diagnostics.get()).toEqual([]);
});

test("it can wait in the middle of an answer, whether somebody watches or not", async () => {
  const { model, say } = createMockModel();
  const seen: unknown[] = [];
  const gate = createGate();
  const heard = vi.fn<() => void>();

  say(MOON, { pause: gate.opened });
  say(MOON, { pause: gate.opened });

  const watched = model.ask({ ...question, partial: (one) => seen.push(one) });
  const answers = Promise.all([watched, model.ask(question)]).then(heard);

  await expect.poll(() => seen).toEqual([{ title: "Mo" }]);
  expect(heard).not.toHaveBeenCalled();

  gate.open();
  await answers;
  expect(seen.at(-1)).toEqual(MOON);
});
