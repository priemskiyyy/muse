import { createMemoryStore } from "@priemskiyyy/muse/mock";
import { attack } from "@priemskiyyy/muse/testing";
import { Cause, Effect, Exit, Fiber, Stream } from "effect";
import { createMuse } from "src/utils/createMuse.fixture";
import { effect } from "src/utils/effect";
import { expect, test } from "vitest";

const MOON = { title: "Moon", text: "It drifts away." };
const TOPIC = { topic: "space" };

const settle = <Value, Failure extends { _tag: string }>(
  work: Effect.Effect<Value, Failure>,
) =>
  Effect.runPromise(
    Effect.match(work, {
      onSuccess: () => ({ _tag: "done" }),
      onFailure: (failure) => failure,
    }),
  );

test("the checked data is the value", async () => {
  const { muse, writer } = createMuse();

  writer.say(MOON);

  expect(await Effect.runPromise(effect(muse).ask.fact(TOPIC))).toEqual(MOON);

  writer.say({ text: "Moon" });

  expect(await Effect.runPromise(effect(muse).ask.length("Moon"))).toEqual({
    text: 4,
  });
});

test("the verdict is the same as the one of `muse.ask`, whatever the models do wrong", async () => {
  const { muse } = createMuse();
  const verdicts = new Set<string>();

  const problems = await attack({
    muse,
    good: { fact: MOON },
    run: async (played) => {
      const { status, ...home } = await played.ask.fact(TOPIC);
      const { ask, stream } = effect(played);

      const answer = await settle(ask.fact(TOPIC));
      const watched = await settle(Stream.runDrain(stream.fact(TOPIC)));

      verdicts.add(status);
      expect(answer._tag).toBe(status);
      expect(watched._tag).toBe(status);

      if (status !== "done") {
        expect(Object.keys(answer).sort()).toEqual(
          ["_tag", ...Object.keys(home)].sort(),
        );
      }
    },
  });

  expect(problems).toEqual([]);
  expect([...verdicts]).toEqual(
    expect.arrayContaining(["done", "invalid", "refused", "unavailable"]),
  );
});

test("whoever interrupts the fiber stops the model, and the next one is not asked", async () => {
  const { backup, muse, writer } = createMuse();
  const { ask, stream } = effect(muse);

  backup.say(MOON);

  for (const work of [ask.fact(TOPIC), Stream.runDrain(stream.fact(TOPIC))]) {
    const { length } = writer.asked;

    writer.fail("silent");

    const fiber = Effect.runFork(work);

    await expect.poll(() => writer.asked).toHaveLength(length + 1);

    const exit = await Effect.runPromise(
      Fiber.interrupt(fiber).pipe(Effect.andThen(Fiber.await(fiber))),
    );

    expect(Exit.hasInterrupts(exit)).toBe(true);
    await expect.poll(() => writer.asked[length]?.signal.aborted).toBe(true);
  }

  expect(backup.asked).toHaveLength(0);
});

test("an answer grows, and its last value is the checked one", async () => {
  const { muse, writer } = createMuse();

  writer.say(MOON);

  const values = await Effect.runPromise(
    effect(muse).stream.fact(TOPIC).pipe(Stream.runCollect),
  );

  expect(values.length).toBeGreaterThan(2);
  expect(values[0]).toMatchObject({ status: "writing", partial: null });
  expect(values.at(-1)).toMatchObject({ status: "done", data: MOON });
  expect(values.slice(0, -1).every(({ status }) => status === "writing")).toBe(
    true,
  );
});

test("whoever reads slowly misses something, and never the end", async () => {
  const { muse, writer } = createMuse();

  writer.say(MOON);

  const values = await Effect.runPromise(
    effect(muse)
      .stream.fact(TOPIC)
      .pipe(
        Stream.tap(() =>
          Effect.promise(async () => {
            await expect.poll(() => muse.diagnostics.get()).toHaveLength(1);
          }),
        ),
        Stream.runCollect,
      ),
  );

  expect(values).toMatchObject([{ status: "writing" }, { status: "done" }]);
});

test("whoever has read enough stops the model", async () => {
  const { muse, writer } = createMuse();

  writer.fail("silent");

  await Effect.runPromise(
    effect(muse).stream.fact(TOPIC).pipe(Stream.take(1), Stream.runDrain),
  );

  expect(writer.asked.every(({ signal }) => signal.aborted)).toBe(true);
});

test(
  "a mistake of the program is a defect, and no error that somebody could handle",
  { timeout: 10_000 },
  async () => {
    const { muse } = createMuse();
    const { ask, stream } = effect(muse);
    const wrong = { topic: "a mistake" };

    for (const work of [
      ask.fact(wrong),
      Stream.runDrain(stream.fact(wrong)),
      ask.fact({ topic: "" }),
      Stream.runDrain(stream.fact({ topic: "" })),
    ]) {
      const exit = await Effect.runPromiseExit(work);

      expect(Exit.isFailure(exit) && Cause.hasDies(exit.cause)).toBe(true);
    }
  },
);

test("a kept answer is paid once, and a question that somebody else has says until when", async () => {
  const store = createMemoryStore();
  const first = createMuse({ store });
  const second = createMuse({ store });

  const gate: (() => void)[] = [];

  const opened = new Promise<void>((resolve) => {
    gate.push(resolve);
  });

  first.writer.say(MOON, { after: opened });

  const work = Effect.runPromise(
    effect(first.muse).ask.fact(TOPIC, { for: "1" }),
  );

  await expect.poll(() => first.writer.asked).toHaveLength(1);

  const early = await Effect.runPromise(
    effect(second.muse)
      .ask.fact(TOPIC, { for: "1" })
      .pipe(Effect.catchTag("running", ({ until }) => Effect.succeed(until))),
  );

  expect(early).toBeInstanceOf(Date);
  gate[0]?.();
  await work;
  expect(
    await Effect.runPromise(effect(second.muse).ask.fact(TOPIC, { for: "1" })),
  ).toEqual(MOON);
  expect(second.writer.asked).toHaveLength(0);
});

test("a budget is one of Muse", async () => {
  const { muse } = createMuse();

  const failure = await Effect.runPromise(
    effect(muse.budget({ usd: 0 }))
      .ask.fact(TOPIC)
      .pipe(Effect.flip),
  );

  expect(failure).toMatchObject({
    _tag: "too expensive",
    because: "budget",
    cost: { usd: 0 },
  });
});
