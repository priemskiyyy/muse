import { runInNewContext } from "node:vm";
import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { createMockModel } from "src/mock/createMockModel";
import type { Store } from "src/types/Store";
import { toCanonical } from "src/utils/internal/toCanonical";
import { toPrint } from "src/utils/internal/toPrint";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod";

// Law 5: one `for` is paid once for a kept answer, also when two ask at once.

const ANOTHER = { code: "another input" };

/** A store that waits before it gives a lease back, until the test lets it go on. */
const createSlowStore = () => {
  const store = createMemoryStore();
  const leaving = createGate();
  const left = createGate();

  const slow: Store = {
    ...store,
    drop: async (ask) => {
      leaving.open();
      await left.opened;
      await store.drop(ask);
    },
  };

  return { leaving, left, store: slow };
};

/** Of `{ topic: "x" }`. */
const PRINT = await toPrint(toCanonical({ topic: "x" }));

describe("on two servers", () => {
  test("one asks, one joins, and the one on the other server hears that somebody asks", async () => {
    const store = createMemoryStore();
    const [berlin, tokyo] = [createWorld({ store }), createWorld({ store })];
    const answering = createGate();

    berlin.writer.say(MOON, { after: answering.opened });

    const both = Promise.all([
      berlin.muse.ask.fact({ topic: "x" }, { for: "1" }),
      berlin.muse.ask.fact({ topic: "x" }, { for: "1" }),
    ]);

    await waitForQuestion(berlin.writer);

    expect(
      await tokyo.muse.ask.fact({ topic: "x" }, { for: "1" }),
    ).toMatchObject({ status: "running" });

    answering.open();

    expect(await both).toMatchObject([
      { status: "done", data: MOON },
      { status: "done", data: MOON },
    ]);
    expect([...berlin.writer.asked, ...tokyo.writer.asked]).toHaveLength(1);

    expect(await tokyo.muse.ask.fact({ topic: "x" }, { for: "1" })).toEqual({
      status: "done",
      data: MOON,
      model: "writer",
      cost: { usd: 0, tokens: { in: 0, out: 0 } },
      attempts: [],
    });
    await expect(
      tokyo.muse.ask.fact({ topic: "y" }, { for: "1" }),
    ).rejects.toMatchObject(ANOTHER);
  });

  test.each(["a letter ".repeat(1_000), "with a \u0000 in it"])(
    "a `for` that no database would take has one answer, too",
    async (purpose) => {
      const store = createMemoryStore();
      const take = vi.spyOn(store, "take");
      const [berlin, tokyo] = [createWorld({ store }), createWorld({ store })];

      berlin.writer.say(MOON);

      await berlin.muse.ask.fact({ topic: "x" }, { for: purpose });

      expect(
        await tokyo.muse.ask.fact({ topic: "x" }, { for: purpose }),
      ).toMatchObject({ status: "done", data: MOON });
      expect(take.mock.lastCall?.[0].key).toMatch(/^[0-9a-f]{64}$/);
    },
  );

  test("when the answer of the store gets lost, the next call does not have to wait for the lease", async () => {
    const store = createMemoryStore();
    const { muse, writer } = createWorld({ store });

    vi.spyOn(store, "take").mockImplementationOnce(async (ask) => {
      await store.take(ask);

      throw new Error("the line broke");
    });
    writer.say(MOON);

    await expect(muse.ask.fact({ topic: "x" }, { for: "1" })).rejects.toThrow(
      "the line broke",
    );
    // And not `running`, for a minute in which nobody asks.
    expect(await muse.ask.fact({ topic: "x" }, { for: "1" })).toMatchObject({
      status: "done",
    });
    expect(writer.asked).toHaveLength(1);
  });

  test("only a good answer is kept", async () => {
    const { backup, muse, writer } = createWorld({
      store: createMemoryStore(),
    });

    writer.fail("refused");
    backup.fail("refused");

    expect((await muse.ask.fact({ topic: "x" }, { for: "2" })).status).toBe(
      "refused",
    );

    writer.say(MOON);

    expect((await muse.ask.fact({ topic: "x" }, { for: "2" })).status).toBe(
      "done",
    );
    expect(muse.diagnostics.get().map(({ store }) => store)).toEqual([
      "let go",
      "kept",
    ]);
  });

  test("whoever hears that it went wrong can ask again at once, on every server", async () => {
    const { leaving, left, store } = createSlowStore();
    const [berlin, tokyo] = [createWorld({ store }), createWorld({ store })];
    const heard: string[] = [];

    berlin.writer.fail("refused");
    berlin.backup.fail("refused");
    tokyo.writer.say(MOON);

    const ask = async ({ muse }: typeof berlin) => {
      const { status } = await muse.ask.fact({ topic: "x" }, { for: "1" });

      heard.push(status);
    };

    const first = ask(berlin);

    await leaving.opened;
    await ask(tokyo);
    left.open();
    await first;
    await ask(tokyo);

    expect(heard).toEqual(["running", "refused", "done"]);
  });

  test("what the model said is kept, so a transform does not run twice", async () => {
    const { muse, writer } = createWorld({ store: createMemoryStore() });

    writer.say({ day: "Monday" });

    for (const store of ["kept", "found"]) {
      expect(await muse.ask.day("x", { for: "3" })).toMatchObject({
        status: "done",
        data: { day: 6 },
      });
      expect(muse.diagnostics.get().at(-1)?.store).toBe(store);
    }
  });

  test("the store gets a fingerprint and not the question", async () => {
    const inputs: string[] = [];
    const store = createMemoryStore();

    const { muse, writer } = createWorld({
      store: {
        ...store,
        take: (ask) => {
          inputs.push(ask.input);

          return store.take(ask);
        },
      },
    });

    writer.say(MOON);
    await muse.ask.fact({ topic: "a secret topic" }, { for: "1" });

    expect(inputs).toEqual([expect.stringMatching(/^[0-9a-f]{64}$/)]);
  });
});

describe("a kept answer that the schema does not take any more", () => {
  test("is asked again, once", async () => {
    const store = createMemoryStore();

    // The last version of the app had another schema.
    await store.take({ key: "fact:1", input: PRINT, lease: "old", lasts: 1 });
    await store.keep({
      key: "fact:1",
      lease: "old",
      value: { headline: "Moon" },
      model: "writer",
    });

    const [berlin, tokyo] = [createWorld({ store }), createWorld({ store })];

    const answering = createGate();

    berlin.writer.say(MOON, { after: answering.opened });
    tokyo.writer.say(MOON, { after: answering.opened });

    const asked = [
      berlin.muse.ask.fact({ topic: "x" }, { for: "1" }),
      tokyo.muse.ask.fact({ topic: "x" }, { for: "1" }),
    ];

    expect((await Promise.race(asked)).status).toBe("running");

    answering.open();

    const statuses = (await Promise.all(asked)).map(({ status }) => status);

    expect(statuses.sort()).toEqual(["done", "running"]);
    expect([...berlin.writer.asked, ...tokyo.writer.asked]).toHaveLength(1);
    expect(
      await tokyo.muse.ask.fact({ topic: "x" }, { for: "1" }),
    ).toMatchObject({ status: "done", cost: { usd: 0 } });
  });

  test("makes room before it is asked again, so the new one is kept", async () => {
    const { leaving, left, store } = createSlowStore();
    const { muse, writer } = createWorld({ store });

    await store.take({ key: "fact:1", input: PRINT, lease: "old", lasts: 1 });
    await store.keep({ key: "fact:1", lease: "old", value: {}, model: "a" });
    writer.say(MOON);

    const answer = muse.ask.fact({ topic: "x" }, { for: "1" });

    await leaving.opened;
    left.open();
    await answer;

    expect(muse.diagnostics.get().at(-1)?.store).toBe("kept");
  });

  test("is asked again when a check is newer than it, too", async () => {
    const store = createMemoryStore();
    const writer = createMockModel();
    const lengths: number[] = [];

    const createVersion = (longest: number) =>
      new Muse({
        store,
        models: { writer: writer.model },
        prompts: {
          title: prompt({
            input: z.object({ topic: z.string() }),
            output: z.object({ title: z.string() }),
            models: ["writer"],
            maxTokens: 100,
            checks: [
              ({ data, input }) => {
                lengths.push(input.topic.length);

                if (data.title.length > longest) {
                  return "Too long";
                }

                return null;
              },
            ],
            write: ({ topic }) => topic,
          }),
        },
      });

    const [before, after] = [createVersion(20), createVersion(5)];

    writer.say({ title: "The Moon" });
    await before.ask.title({ topic: "x" }, { for: "1" });
    writer.say({ title: "Moon" });

    for (const cost of [{ usd: ONE }, { usd: 0 }]) {
      expect(await after.ask.title({ topic: "x" }, { for: "1" })).toMatchObject(
        { status: "done", data: { title: "Moon" }, cost },
      );
    }

    expect(writer.asked).toHaveLength(2);
    // It knows the question, also when the answer comes out of the store.
    expect(lengths).toEqual([1, 1, 1, 1]);
  });

  test("is paid for when somebody older puts it back every time", async () => {
    const store = createMemoryStore();

    const stubborn: Store = {
      ...store,
      take: async () => ({
        status: "kept",
        value: { headline: "Moon" },
        model: "writer",
        lease: "old",
      }),
    };

    const { muse, writer } = createWorld({ store: stubborn });

    writer.say(MOON);

    expect(await muse.ask.fact({ topic: "x" }, { for: "1" })).toMatchObject({
      status: "done",
      cost: { usd: ONE },
    });
    expect(muse.diagnostics.get().at(-1)?.store).toBeNull();
  });
});

describe("a store that breaks", () => {
  const broken = async () => {
    throw new Error("the database is away");
  };

  test("before anybody was asked, it is an error, and nobody pays", async () => {
    const { muse, writer } = createWorld({
      store: { ...createMemoryStore(), take: broken },
    });

    await expect(muse.ask.fact({ topic: "x" }, { for: "1" })).rejects.toThrow(
      "the database is away",
    );
    expect(writer.asked).toEqual([]);
  });

  test("after the answer, it does not take away what was paid for", async () => {
    const { backup, muse, writer } = createWorld({
      store: { ...createMemoryStore(), keep: broken, drop: broken },
    });

    writer.say(MOON);

    expect((await muse.ask.fact({ topic: "x" }, { for: "1" })).status).toBe(
      "done",
    );
    expect(muse.diagnostics.get().at(-1)?.store).toBe("broken");

    writer.fail("refused");
    backup.fail("refused");

    expect((await muse.ask.fact({ topic: "x" }, { for: "2" })).status).toBe(
      "refused",
    );
  });
});

describe("two who wait for one answer", () => {
  test("one may leave, and the other gets it", async () => {
    const { muse, writer } = createWorld();
    const [one, two] = [new AbortController(), new AbortController()];
    const answering = createGate();

    writer.say(MOON, { after: answering.opened });

    const first = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: one.signal },
    );

    const second = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: two.signal },
    );

    await waitForQuestion(writer);
    one.abort();

    expect(await first).toEqual({
      status: "stopped",
      cost: { usd: 0, tokens: { in: 0, out: 0 } },
      attempts: [],
    });

    answering.open();

    expect(await second).toMatchObject({
      status: "done",
      cost: { usd: ONE },
    });
  });

  test("the model stops with the last one, who gets the bill", async () => {
    const { muse, writer } = createWorld();
    const stop = new AbortController();

    writer.fail("silent");

    const asked = muse.ask.fact(
      { topic: "x" },
      { for: "2", signal: stop.signal },
    );

    await waitForQuestion(writer);
    stop.abort();

    expect(await asked).toMatchObject({
      status: "stopped",
      cost: { usd: null },
      attempts: [{ status: "stopped" }],
    });
    expect(writer.asked.at(-1)?.signal.aborted).toBe(true);
  });

  test("whoever has left before asks nobody", async () => {
    const store = createMemoryStore();
    const taken = vi.spyOn(store, "take");
    const { muse, writer } = createWorld({ store });
    const stop = new AbortController();

    stop.abort();

    expect(
      await muse.ask.fact({ topic: "x" }, { for: "1", signal: stop.signal }),
    ).toMatchObject({ status: "stopped", cost: { usd: 0 } });
    expect(writer.asked).toEqual([]);
    expect(taken).not.toHaveBeenCalled();
  });

  test("whoever comes while the last one leaves is not stopped with it", async () => {
    const { muse, writer } = createWorld();
    const stop = new AbortController();

    writer.fail("silent");
    writer.say(MOON);

    const first = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: stop.signal },
    );

    await waitForQuestion(writer);
    stop.abort();

    const second = muse.ask.fact({ topic: "x" }, { for: "1" });

    expect((await first).status).toBe("stopped");
    expect(await second).toMatchObject({
      status: "done",
      cost: { usd: ONE },
    });
  });

  test("an input of another realm is the same input, and an object of a class is none", async () => {
    const { muse, writer } = createWorld({ store: createMemoryStore() });

    const ask = (source: string): unknown => {
      const given: unknown = runInNewContext(`(${source})`);

      return Reflect.apply(muse.ask.fact, undefined, [given, { for: "1" }]);
    };

    writer.say(MOON);

    expect(await ask('{ topic: "x" }')).toMatchObject({ status: "done" });
    expect(await muse.ask.fact({ topic: "x" }, { for: "1" })).toMatchObject({
      status: "done",
    });
    expect(writer.asked).toHaveLength(1);
    await expect(ask('{ topic: "y" }')).rejects.toMatchObject(ANOTHER);
    await expect(
      ask('new (class Mine { topic = "x" })()'),
    ).rejects.toMatchObject({ code: "bad input" });
  });

  test("whoever comes while the lease is given back waits for that, and then asks", async () => {
    const { leaving, left, store } = createSlowStore();
    const { muse, writer } = createWorld({ store });
    const stop = new AbortController();

    writer.fail("silent");
    writer.say(MOON);

    const first = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: stop.signal },
    );

    await waitForQuestion(writer);
    stop.abort();
    await leaving.opened;

    const second = muse.ask.fact({ topic: "x" }, { for: "1" });

    left.open();

    expect((await first).status).toBe("stopped");
    expect(await second).toMatchObject({
      status: "done",
      cost: { usd: ONE },
    });
  });

  test("whoever comes with another input after the last one left is the first one of the next", async () => {
    const { muse, writer } = createWorld({ store: createMemoryStore() });
    const stop = new AbortController();

    writer.fail("silent");

    const first = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: stop.signal },
    );

    await waitForQuestion(writer);
    writer.say(MOON);
    stop.abort();

    expect(await muse.ask.fact({ topic: "y" }, { for: "1" })).toMatchObject({
      status: "done",
    });
    expect((await first).status).toBe("stopped");
  });

  test("what goes wrong for somebody who has left is not told to the next one", async () => {
    const stop = new AbortController();
    const paying = createGate();
    const failing = createGate();
    const { muse, writer } = createWorld();

    const { ask } = muse.budget({
      spend: async (_, work) => {
        await work();
        paying.open();
        await failing.opened;

        throw new Error("the database is away");
      },
    });

    writer.fail("silent");

    const first = ask.fact({ topic: "x" }, { for: "1", signal: stop.signal });
    const failed = expect(first).rejects.toThrow("the database is away");

    await waitForQuestion(writer);
    stop.abort();
    await paying.opened;

    writer.say(MOON);

    const second = muse.ask.fact({ topic: "x" }, { for: "1" });

    failing.open();
    await failed;

    expect((await second).status).toBe("done");
  });

  test("the error about two inputs has nothing of the question in it", async () => {
    const { muse, writer } = createWorld({ store: createMemoryStore() });
    const secret = "the merger with Globex";
    const answering = createGate();

    writer.say(MOON, { after: answering.opened });

    const first = muse.ask.fact({ topic: secret }, { for: secret });
    const askOther = () => muse.ask.fact({ topic: "y" }, { for: secret });

    await waitForQuestion(writer);

    const during = askOther().catch((error: unknown) => `${error}`);

    answering.open();
    await first;

    const after = askOther().catch((error: unknown) => `${error}`);

    for (const message of [await during, await after]) {
      expect(message).toContain('of "fact"');
      expect(message).not.toContain("Globex");
    }
  });

  test("the costs of all answers are what was paid", async () => {
    const { muse, writer } = createWorld();

    writer.say(MOON, { after: "2ms" });

    const answers = await Promise.all(
      Array.from({ length: 5 }, () =>
        muse.ask.fact({ topic: "x" }, { for: "1" }),
      ),
    );

    const costs = answers.map((answer) => {
      if (answer.status !== "done") {
        throw new Error(answer.status);
      }

      return answer.cost.usd;
    });

    expect(costs.sort()).toEqual([0, 0, 0, 0, ONE]);
  });

  test("two inputs at once are a mistake, also without a store", async () => {
    const { muse, writer } = createWorld();

    const answering = createGate();

    writer.say(MOON, { after: answering.opened });

    const first = muse.ask.fact({ topic: "x" }, { for: "1" });

    await expect(
      muse.ask.fact({ topic: "y" }, { for: "1" }),
    ).rejects.toMatchObject(ANOTHER);

    answering.open();

    expect((await first).status).toBe("done");
  });

  test("the first one of two inputs is the one that counts, however long it is", async () => {
    const { muse, writer } = createWorld();
    const long = "x".repeat(4_000);

    writer.say(MOON);

    const [first, second] = await Promise.allSettled([
      muse.ask.fact({ topic: long }, { for: "1" }),
      muse.ask.fact({ topic: "y" }, { for: "1" }),
    ]);

    expect(first.status).toBe("fulfilled");
    expect(second).toMatchObject({ status: "rejected", reason: ANOTHER });
  });

  test("one `for` belongs to one prompt", async () => {
    const { muse, writer } = createWorld();

    writer.say("keep", { prompt: "cut" });
    writer.say({ day: "Monday" }, { prompt: "day" });

    const [day, cut] = await Promise.all([
      muse.ask.day("Monday", { for: "1" }),
      muse.ask.cut("scene", { for: "1" }),
    ]);

    expect([day.status, cut.status]).toEqual(["done", "done"]);
  });
});

describe("a lease", () => {
  test("is taken again before the next attempt, and lost when somebody was quicker", async () => {
    let time = 1_000_000;

    const now = () => time;
    const store = createMemoryStore({ now });
    const taken = vi.spyOn(store, "take");
    const { backup, muse, writer } = createWorld({ now, store });
    const other = createWorld({ now, store });

    // It thinks for longer than the lease is good for.
    writer.model.ask = async () => {
      time += 60_000;
      other.writer.say(MOON);

      const { status } = await other.muse.ask.fact(
        { topic: "x" },
        { for: "1" },
      );

      expect(status).toBe("done");

      return { status: "refused", cost: { usd: 0.001, tokens: null } };
    };

    backup.say(MOON);

    // What was paid does not get lost, and nobody pays for a second answer.
    expect(await muse.ask.fact({ topic: "x" }, { for: "1" })).toMatchObject({
      status: "refused",
      cost: { usd: 0.001 },
    });
    expect(backup.asked).toEqual([]);
    expect(taken).toHaveBeenCalledTimes(3);
    // The answer of the other one is still there.
    expect((await muse.ask.fact({ topic: "x" }, { for: "1" })).status).toBe(
      "done",
    );
  });

  test("whoever could pay for no model until somebody else asked hears that it runs", async () => {
    let time = 1_000_000;

    const now = () => time;
    const store = createMemoryStore({ now });
    const other = createWorld({ now, store });
    const answering = createGate();

    const { backup, muse, writer } = createWorld({
      now,
      store,
      budget: {
        // The line is so long that the lease is over.
        spend: async (_, work) => {
          time += 60_000;
          other.writer.say(MOON, { after: answering.opened });

          const theirs = other.muse.ask.fact({ topic: "x" }, { for: "1" });

          await waitForQuestion(other.writer);

          const { value } = await work();

          answering.open();
          await theirs;

          return { status: "done", value };
        },
      },
    });

    // So dear that the prompt itself forbids it.
    writer.model.price = { in: 1_000, out: 1_000 };

    expect(await muse.ask.fact({ topic: "x" }, { for: "1" })).toMatchObject({
      status: "running",
    });
    expect(backup.asked).toEqual([]);
  });

  test("whoever leaves while it is taken again asks nobody", async () => {
    let time = 1_000_000;

    const now = () => time;
    const store = createMemoryStore({ now });
    const stop = new AbortController();
    const taking = createGate();

    const { backup, muse, writer } = createWorld({
      now,
      store: {
        ...store,
        take: async (ask) => {
          if (time > 1_000_000) {
            stop.abort();
            await taking.opened;
          }

          return store.take(ask);
        },
      },
    });

    writer.model.ask = async () => {
      time += 20_000;

      return { status: "refused", cost: { usd: 0.001, tokens: null } };
    };

    const asked = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: stop.signal },
    );

    taking.open();

    expect((await asked).status).toBe("stopped");
    expect(backup.asked).toEqual([]);
  });

  test("lasts as long as the model may take, and a little longer", async () => {
    const store = createMemoryStore();
    const taken = vi.spyOn(store, "take");
    const { muse, writer } = createWorld({ store });

    writer.say(MOON);
    await muse.ask.fact({ topic: "x" }, { for: "1" });

    // The prompt says `timeout: "4s"`.
    expect(taken).toHaveBeenCalledWith(
      expect.objectContaining({ key: "fact:1", input: PRINT, lasts: 34_000 }),
    );
  });

  test("goes on when nobody else took it", async () => {
    let time = 1_000_000;

    const now = () => time;
    const store = createMemoryStore({ now });
    const { backup, muse, writer } = createWorld({ now, store });

    writer.model.ask = async () => {
      time += 60_000;

      return { status: "refused", cost: { usd: 0, tokens: null } };
    };

    backup.say(MOON);

    expect((await muse.ask.fact({ topic: "x" }, { for: "1" })).status).toBe(
      "done",
    );
  });

  test("that ran out in the line for the money lets nobody be asked twice", async () => {
    let time = 1_000_000;

    const now = () => time;
    const store = createMemoryStore({ now });
    const { muse, writer } = createWorld({ now, store });

    const slow = muse.budget({
      spend: async (_, work) => {
        time += 60_000;
        await store.take({
          key: "fact:1",
          input: PRINT,
          lease: "another server",
          lasts: 60_000,
        });

        return { status: "done", value: (await work()).value };
      },
    });

    expect(await slow.ask.fact({ topic: "x" }, { for: "1" })).toEqual({
      status: "running",
      until: new Date(time + 60_000),
    });
    expect(writer.asked).toEqual([]);
    expect(muse.diagnostics.get().at(-1)?.status).toBe("running");
  });

  test("is given back when the program makes a mistake", async () => {
    const store = createMemoryStore();
    const dropped = vi.spyOn(store, "drop");
    const { muse } = createWorld({ store });

    vi.spyOn(muse.prompts.fact, "write").mockImplementation(() => {
      throw new Error("no such topic");
    });

    await expect(muse.ask.fact({ topic: "x" }, { for: "1" })).rejects.toThrow(
      "no such topic",
    );
    expect(dropped).toHaveBeenCalledTimes(1);
  });
});

describe("a store that says nothing", () => {
  /** A store whose `take` hangs, from this call on, until the test lets it go on. */
  const createHanging = (from: number, now = Date.now) => {
    const store = createMemoryStore({ now });
    const hanging = createGate();
    const released = createGate();
    let calls = 0;

    const slow: Store = {
      ...store,
      take: async (ask) => {
        calls += 1;

        if (calls === from) {
          hanging.open();
          await released.opened;
        }

        return store.take(ask);
      },
      drop: async (ask) => {
        // It is one database, so it says nothing to this either.
        if (calls >= from) {
          await released.opened;
        }

        await store.drop(ask);
      },
    };

    return { hanging, released, store, slow };
  };

  test("does not keep whoever leaves, and nobody who comes after them", async () => {
    const { hanging, slow } = createHanging(1);
    const { muse, writer } = createWorld({ store: slow });
    const stop = new AbortController();

    const first = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: stop.signal },
    );

    await hanging.opened;
    stop.abort();
    expect(await first).toMatchObject({ status: "stopped", cost: { usd: 0 } });

    writer.say(MOON);
    expect((await muse.ask.fact({ topic: "x" }, { for: "1" })).status).toBe(
      "done",
    );
  }, 2_000);

  test("gives back what it gave too late", async () => {
    const { hanging, released, slow, store } = createHanging(1);
    const { muse } = createWorld({ store: slow });
    const stop = new AbortController();
    const drop = vi.spyOn(slow, "drop");

    const first = muse.ask.fact(
      { topic: "x" },
      { for: "1", signal: stop.signal },
    );

    await hanging.opened;
    stop.abort();
    await first;
    expect(drop).not.toHaveBeenCalled();
    released.open();
    await vi.waitFor(() => expect(drop).toHaveBeenCalledTimes(1), {
      interval: 1,
    });

    expect(
      await store.take({
        key: "fact:1",
        input: PRINT,
        lease: "another server",
        lasts: 1_000,
      }),
    ).toEqual({ status: "mine" });
  }, 2_000);

  test("holds no money for somebody who has left", async () => {
    let time = 1_000_000;

    const now = () => time;
    const { hanging, slow } = createHanging(2, now);
    const { backup, muse, writer } = createWorld({ now, store: slow });
    const { ask, budget } = muse.budget({ usd: 0.0015 });
    const stop = new AbortController();

    writer.say(() => {
      // So the lease has to be taken again for the next model.
      time += 20_000;

      return { title: 1 };
    });

    const answer = ask.fact({ topic: "x" }, { for: "1", signal: stop.signal });

    await hanging.opened;
    stop.abort();

    expect(await answer).toMatchObject({
      status: "stopped",
      cost: { usd: ONE },
    });
    expect(backup.asked).toEqual([]);
    expect([budget.spent(), budget.left()]).toEqual([ONE, 0.0012]);
  }, 2_000);
});

test("a store that breaks before the next model costs only what was asked", async () => {
  let time = 1_000_000;
  let calls = 0;

  const now = () => time;
  const store = createMemoryStore({ now });

  const { backup, muse, writer } = createWorld({
    now,
    store: {
      ...store,
      take: async (ask) => {
        calls += 1;

        if (calls === 2) {
          throw new Error("the database is away");
        }

        return store.take(ask);
      },
    },
  });

  const { ask, budget } = muse.budget({ usd: 1 });

  writer.say(() => {
    time += 20_000;

    return { title: 1 };
  });

  await expect(ask.fact({ topic: "x" }, { for: "1" })).rejects.toThrow(
    "the database is away",
  );
  expect(backup.asked).toEqual([]);
  expect(budget.spent()).toBe(ONE);
});

describe("two who wait and have budgets of their own", () => {
  test("do not hear that the other one has no money", async () => {
    const { muse, writer } = createWorld();
    const [poor, rich] = [muse.budget({ usd: 0 }), muse.budget({ usd: 1 })];

    writer.say(MOON);

    const [first, second] = await Promise.all([
      poor.ask.fact({ topic: "x" }, { for: "1" }),
      rich.ask.fact({ topic: "x" }, { for: "1" }),
    ]);

    expect(first).toMatchObject({ status: "too expensive", because: "budget" });
    expect(second).toMatchObject({ status: "done", cost: { usd: ONE } });
    expect(rich.budget.spent()).toBe(ONE);
  });

  test("hear the same when it is not about the money", async () => {
    const { backup, muse, writer } = createWorld();
    const [one, other] = [muse.budget({ usd: 1 }), muse.budget({ usd: 1 })];

    writer.fail("refused");
    backup.fail("refused");

    const answers = await Promise.all([
      one.ask.fact({ topic: "x" }, { for: "1" }),
      other.ask.fact({ topic: "x" }, { for: "1" }),
    ]);

    expect(answers.map(({ status }) => status)).toEqual(["refused", "refused"]);
    expect(writer.asked).toHaveLength(1);
  });

  test("and nobody asks a budget twice that has said no", async () => {
    const { muse, writer } = createWorld();
    const { ask, budget } = muse.budget({ usd: 0 });
    const spend = vi.spyOn(budget, "spend");

    const answers = await Promise.all([
      ask.fact({ topic: "x" }, { for: "1" }),
      ask.fact({ topic: "x" }, { for: "1" }),
    ]);

    expect(answers.map(({ status }) => status)).toEqual([
      "too expensive",
      "too expensive",
    ]);
    expect(writer.asked).toEqual([]);
    // Once for each model.
    expect(spend).toHaveBeenCalledTimes(2);
  });
});

test("what a model left out is found again, and not nothing", async () => {
  const writer = createMockModel();

  const muse = new Muse({
    store: createMemoryStore(),
    models: { writer: writer.model },
    prompts: {
      cut: prompt({
        input: z.string(),
        output: z.enum(["keep", "drop"]).default("keep"),
        models: ["writer"],
        maxTokens: 100,
        write: (scene) => scene,
      }),
    },
  });

  writer.model.ask = async () => ({
    status: "said",
    value: {},
    cost: { usd: 0, tokens: null },
  });

  const ask = () => muse.ask.cut("scene", { for: "1" });

  expect(await ask()).toMatchObject({ status: "done", data: "keep" });
  expect(await ask()).toMatchObject({ status: "done", data: "keep" });
  expect(muse.diagnostics.get().map(({ store }) => store)).toEqual([
    "kept",
    "found",
  ]);
});
