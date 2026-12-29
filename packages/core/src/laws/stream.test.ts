import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import { expect, test, vi } from "vitest";

test("a stream grows, starts again with another model, and ends with an answer", async () => {
  const { backup, muse, writer } = createWorld();

  writer.model.ask = async ({ partial }) => {
    partial?.({ title: "Wrong" });

    return { status: "refused", cost: { usd: 0, tokens: null } };
  };

  backup.say(MOON);

  const run = muse.stream.fact({ topic: "a" });
  const seen = [run.get()];

  // `useSyncExternalStore` wants the same object as long as nothing happened.
  expect(run.get()).toBe(run.get());

  run.subscribe(() => seen.push(run.get()));

  const answer = await run.answer;

  expect(seen.slice(0, -1)).toEqual([
    { status: "writing", partial: null, model: "writer", isRestarted: false },
    {
      status: "writing",
      partial: { title: "Wrong" },
      model: "writer",
      isRestarted: false,
    },
    ...[
      null,
      { title: "Mo" },
      { title: "Moon" },
      { title: "Moon", text: "It drift" },
      MOON,
    ].map((partial) => ({
      status: "writing",
      partial,
      model: "backup",
      isRestarted: true,
    })),
  ]);
  expect(seen.at(-1)).toBe(answer);
  expect(answer).toMatchObject({ status: "done", data: MOON });
});

test("one word is shown without the object around it", async () => {
  const { muse, writer } = createWorld();

  writer.say("keep");

  const run = muse.stream.cut("scene");
  const seen: unknown[] = [];

  run.subscribe(() => {
    const state = run.get();

    seen.push(state.status === "writing" ? state.partial : state.status);
  });

  await run.answer;

  expect(seen).toEqual(["ke", "keep", "done"]);
});

test("what cannot be shown yet is shown as nothing", async () => {
  const { muse, writer } = createWorld();

  writer.model.ask = async ({ partial }) => {
    partial?.({});
    partial?.("no object at all");
    partial?.({ value: "ke" });

    return {
      status: "said",
      value: { value: "keep" },
      cost: { usd: 0, tokens: null },
    };
  };

  const run = muse.stream.cut("scene");
  const seen: unknown[] = [];

  run.subscribe(() => {
    const state = run.get();

    seen.push(state.status === "writing" ? state.partial : state.status);
  });

  await run.answer;

  expect(seen).toEqual([null, null, "ke", "done"]);
});

test("a model that was too expensive does not make it a new start", async () => {
  const { backup, muse, writer } = createWorld();

  writer.model.price = { in: 1, out: 200 };
  backup.say(MOON);

  const run = muse.stream.fact({ topic: "a" });
  const restarts: boolean[] = [];

  run.subscribe(() => {
    const state = run.get();

    if (state.status === "writing") {
      restarts.push(state.isRestarted);
    }
  });

  expect((await run.answer).status).toBe("done");
  expect(new Set(restarts)).toEqual(new Set([false]));
});

test("a stream can be stopped, by itself and by a signal", async () => {
  const { muse, writer } = createWorld();
  const stop = new AbortController();

  writer.fail("silent");
  writer.fail("silent");

  const first = muse.stream.fact({ topic: "a" });
  const second = muse.stream.fact({ topic: "a" }, { signal: stop.signal });

  await waitForQuestion(writer, 2);
  first.stop();
  stop.abort();

  expect((await first.answer).status).toBe("stopped");
  expect((await second.answer).status).toBe("stopped");
  expect(first.get().status).toBe("stopped");

  const late = muse.stream.fact({ topic: "a" }, { signal: stop.signal });

  expect((await late.answer).status).toBe("stopped");
  expect(writer.asked).toHaveLength(2);
});

test("what a model writes after a stop is not shown", async () => {
  const { muse, writer } = createWorld();
  const late: (() => void)[] = [];

  writer.model.ask = ({ partial }) => {
    late.push(() => partial?.({ title: "Too late" }));

    return new Promise(() => {});
  };

  const run = muse.stream.fact({ topic: "a" });

  await vi.waitFor(() => expect(late).toHaveLength(1), { interval: 1 });
  run.stop();
  await run.answer;
  late.forEach((write) => write());

  expect(run.get().status).toBe("stopped");
});

test("a stream has a budget, too", async () => {
  const { muse } = createWorld();
  const video = muse.budget({ usd: 0.000001 });

  expect(await video.stream.cut("scene").answer).toMatchObject({
    status: "too expensive",
    because: "budget",
  });
});

test("a wrong input is an error of the stream", async () => {
  const { muse } = createWorld();

  await expect(muse.stream.fact({ topic: "" }).answer).rejects.toMatchObject({
    code: "bad input",
  });
});

test("a stream can be stopped when it hears that the next model begins", async () => {
  const { backup, muse, writer } = createWorld();
  const { budget, stream } = muse.budget({ usd: 1 });

  writer.say({ title: 1, text: "It drifts" });

  const run = stream.fact({ topic: "a" });

  run.subscribe(() => {
    const state = run.get();

    if (state.status === "writing" && state.isRestarted) {
      run.stop();
    }
  });

  expect(await run.answer).toMatchObject({
    status: "stopped",
    attempts: [{ model: "writer" }],
  });
  expect(run.get().status).toBe("stopped");
  expect(backup.asked).toEqual([]);
  expect(budget.spent()).toBe(ONE);
});
