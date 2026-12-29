import { connect } from "src/laws/connect.fixture";
import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import { attack } from "src/testing/attack";
import { serve } from "src/utils/serve";
import { expect, test } from "vitest";

// Law 7: whoever asks from outside gets the same verdict as whoever asks at home, and hears nothing about us.

const TOPIC = { topic: "space" };

test("a stranger gets the same verdict, whatever the models do wrong", async () => {
  const { muse } = createWorld();

  const verdicts = new Set<string>();

  const problems = await attack({
    muse,
    good: { fact: MOON },
    run: async (played) => {
      const { ask, stream } = connect(serve({ muse: played, open: ["fact"] }));

      const home = await played.ask.fact(TOPIC);
      const outside = await ask.fact(TOPIC);
      const watched = await stream.fact(TOPIC).answer;

      verdicts.add(home.status);
      expect([outside.status, watched.status]).toEqual([
        home.status,
        home.status,
      ]);
      expect(watched).toEqual(outside);
      expect(JSON.stringify(outside)).not.toMatch(/writer|backup|usd|issues/);
    },
  });

  expect(problems).toEqual([]);
  expect([...verdicts]).toEqual(
    expect.arrayContaining(["done", "invalid", "refused", "unavailable"]),
  );
});

test("an answer grows on the other side, and the last thing there is the checked one", async () => {
  const { muse, writer } = createWorld();
  const { stream } = connect(serve({ muse, open: ["fact"] }));

  writer.say(MOON);

  const run = stream.fact(TOPIC);
  const seen: unknown[] = [];

  run.subscribe(() => seen.push(run.get()));

  expect(run.get()).toEqual({
    status: "writing",
    partial: null,
    isRestarted: false,
  });
  expect(await run.answer).toEqual({ status: "done", data: MOON });
  expect(run.get()).toBe(await run.answer);
  expect(seen).toContainEqual({
    status: "writing",
    partial: MOON,
    isRestarted: false,
  });
  expect(seen.length).toBeGreaterThan(2);
});

test("a second attempt takes away what belongs to the first one", async () => {
  const { backup, muse, writer } = createWorld();
  const { stream } = connect(serve({ muse, open: ["fact"] }));

  writer.say({ title: "Wrong" });
  backup.say(MOON);

  const run = stream.fact(TOPIC);
  const seen: unknown[] = [];

  run.subscribe(() => seen.push(run.get()));

  expect(await run.answer).toEqual({ status: "done", data: MOON });
  expect(seen).toContainEqual({
    status: "writing",
    partial: null,
    isRestarted: true,
  });
});

test("a stop in the browser stops the model on the server", async () => {
  const { backup, muse, writer } = createWorld();
  const { stream } = connect(serve({ muse, open: ["fact"] }));

  writer.fail("silent");
  backup.say(MOON);

  const run = stream.fact(TOPIC);

  await waitForQuestion(writer);
  run.stop();

  // At once, and not when the server has heard it.
  expect(run.get()).toEqual({ status: "stopped" });
  expect(await run.answer).toEqual({ status: "stopped" });
  await expect.poll(() => writer.asked[0]?.signal.aborted).toBe(true);
  expect(backup.asked).toHaveLength(0);
});

test("a signal of the browser stops it, too", async () => {
  const { muse, writer } = createWorld();
  const { ask, stream } = connect(serve({ muse, open: ["fact"] }));

  for (const start of [ask.fact, stream.fact]) {
    const { length } = writer.asked;
    const stop = new AbortController();

    writer.fail("silent");

    const started = start(TOPIC, { signal: stop.signal });

    await waitForQuestion(writer, length + 1);
    stop.abort();

    const answer = "answer" in started ? started.answer : started;

    expect(await answer).toEqual({ status: "stopped" });
    await expect.poll(() => writer.asked[length]?.signal.aborted).toBe(true);
  }
});

test("whoever is slow gets fewer pieces, and all of the answer", async () => {
  const { muse, writer } = createWorld();
  const server = serve({ muse, open: ["fact"] });
  const gate = createGate();

  writer.say(MOON, { after: gate.opened });

  const response = await server.respond(
    new Request("https://app.test/muse/fact", {
      method: "POST",
      headers: {
        accept: "text/event-stream",
        "content-type": "application/json",
      },
      body: JSON.stringify(TOPIC),
    }),
    { prompt: "fact" },
  );

  // Nobody reads while the model writes.
  gate.open();
  await expect
    .poll(() => muse.diagnostics.get())
    .toMatchObject([{ status: "done" }]);

  const events = (await response.text()).split("\n\n").slice(0, -1);

  expect(events).toHaveLength(2);
  expect(events.at(-1)).toContain("It drifts away.");
});
