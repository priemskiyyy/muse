import type { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMockClient } from "src/mock/createMockClient";
import { createPublicAnswers } from "src/testing/createPublicAnswers";
import type { Served } from "src/types/Served";
import { expect, test } from "vitest";

type Fact = Served<
  Pick<ReturnType<typeof createWorld>["muse"]["prompts"], "fact" | "shorter">,
  false
>;

const TOPIC = { topic: "space" };

test("a test says what comes back, piece by piece", async () => {
  const { answer, asked, muse, write } = createMockClient<Fact>();
  const run = muse.stream.fact(TOPIC);

  expect(asked).toMatchObject([{ prompt: "fact", input: TOPIC }]);

  write("fact", { title: "Mo" });
  expect(run.get()).toEqual({
    status: "writing",
    partial: { title: "Mo" },
    isRestarted: false,
  });

  write("fact", null, { isRestarted: true });
  expect(run.get()).toMatchObject({ partial: null, isRestarted: true });

  answer("fact", { status: "done", data: MOON });
  expect(await run.answer).toEqual({ status: "done", data: MOON });
});

test("what is said before somebody asks waits for them, question by question", async () => {
  const { answer, muse, write } = createMockClient<Fact>();

  write("fact", { title: "Mo" });
  answer("fact", { status: "refused" });
  answer("fact", { status: "too expensive" });
  answer("shorter", { status: "invalid" });

  expect(await muse.ask.shorter({ text: "long" })).toEqual({
    status: "invalid",
  });
  expect(await muse.ask.fact(TOPIC)).toEqual({ status: "refused" });
  expect(await muse.ask.fact(TOPIC)).toEqual({ status: "too expensive" });
});

test("whoever stops hears nothing any more, and the next one gets the answer", async () => {
  const { answer, asked, muse } = createMockClient<Fact>();
  const page = new AbortController();
  const first = muse.stream.fact(TOPIC);
  const second = muse.stream.fact(TOPIC, { signal: page.signal });
  const third = muse.stream.fact(TOPIC);

  first.stop();
  page.abort();
  answer("fact", { status: "done", data: MOON });

  expect(await first.answer).toEqual({ status: "stopped" });
  expect(await second.answer).toEqual({ status: "stopped" });
  expect(await third.answer).toMatchObject({ status: "done" });
  expect(asked.map(({ signal }) => signal.aborted)).toEqual([
    true,
    true,
    false,
  ]);
});

test("there is one public answer of every kind, and a client takes each of them", async () => {
  const answers = createPublicAnswers(MOON);
  const { answer, muse } = createMockClient<Fact>();

  for (const [name, one] of Object.entries(answers)) {
    expect(one.status).toBe(name);
    answer("fact", one);
    expect(await muse.ask.fact(TOPIC)).toEqual(one);
  }

  expect(answers).not.toHaveProperty("running");
  expect(createPublicAnswers(MOON, { keeps: true }).running.status).toBe(
    "running",
  );
});
