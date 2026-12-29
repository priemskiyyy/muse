import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { expect, test } from "vitest";

// Law 6: no text of a question or an answer is in the diagnostics.

test("diagnostics have the money, and never a word", async () => {
  const { backup, muse, writer } = createWorld({
    store: createMemoryStore(),
  });

  writer.say({ title: "a secret", text: "x".repeat(41) });
  backup.say({ title: "a secret", text: "Fine" });

  await muse.ask.fact({ topic: "a secret topic" }, { for: "a secret id" });

  const all = muse.diagnostics.get();
  const some: unknown = expect.any(Number);

  expect(all).toEqual([
    {
      at: some,
      prompt: "fact",
      status: "done",
      took: some,
      store: "kept",
      costs: null,
      cost: { usd: 2 * ONE, tokens: { in: 200, out: 100 } },
      attempts: [
        expect.objectContaining({ model: "writer", status: "invalid" }),
        expect.objectContaining({ model: "backup", status: "said" }),
      ],
    },
  ]);
  expect(JSON.stringify(all)).not.toMatch(/secret|Fine|Too/);
});

test("they say how long it took, by your clock", async () => {
  let time = 0;

  const { muse, writer } = createWorld({ now: () => time });

  writer.model.ask = async () => {
    time += 250;

    return {
      status: "said",
      value: MOON,
      cost: { usd: ONE, tokens: null },
    };
  };

  await muse.ask.fact({ topic: "a" });

  expect(muse.diagnostics.get()).toMatchObject([
    { at: 250, took: 250, attempts: [{ took: 250 }] },
  ]);
});

test("only the last hundred are there, and somebody may listen", async () => {
  const { muse, writer } = createWorld();
  let heard = 0;

  const forget = muse.diagnostics.subscribe(() => {
    heard += 1;
  });

  for (let turn = 0; turn < 105; turn += 1) {
    writer.say("keep");
    await muse.ask.cut("scene");
  }

  forget();
  writer.say("keep");
  await muse.ask.cut("scene");

  expect(heard).toBe(105);
  expect(muse.diagnostics.get()).toHaveLength(100);
});
