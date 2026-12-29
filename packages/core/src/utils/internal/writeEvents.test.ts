import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Shown } from "src/types/internal/Shown";
import { startRun } from "src/utils/internal/startRun";
import { writeEvents } from "src/utils/internal/writeEvents";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const REFUSED: AnyAnswer = {
  status: "refused",
  cost: { usd: 0, tokens: null },
  attempts: [],
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const start = () => {
  const ends: {
    resolve: (answer: AnyAnswer) => void;
    reject: (error: Error) => void;
  }[] = [];

  const shows: ((shown: Shown) => void)[] = [];
  const signals: AbortSignal[] = [];

  const run = startRun({
    model: "writer",
    signal: undefined,
    ask: ({ show, signal }) =>
      new Promise((resolve, reject) => {
        shows.push(show);
        signals.push(signal);
        ends.push({ resolve, reject });
      }),
  });

  let listeners = 0;

  const subscribe = (listener: () => void) => {
    const forget = run.subscribe(listener);

    listeners += 1;

    return () => {
      listeners -= 1;
      forget();
    };
  };

  const reader = writeEvents({ ...run, subscribe }).getReader();
  const decoder = new TextDecoder();

  const read = async () => {
    const { value } = await reader.read();

    if (value === undefined) {
      return null;
    }

    return decoder.decode(value);
  };

  return {
    read,
    reader,
    show: (partial: unknown) =>
      shows[0]?.({ partial, model: "writer", isRestarted: false }),
    end: (answer: AnyAnswer) => ends[0]?.resolve(answer),
    fail: (error: Error) => ends[0]?.reject(error),
    isStopped: () => signals[0]?.aborted,
    countListeners: () => listeners,
  };
};

test("the first event comes at once, so that the screen knows that somebody is there", async () => {
  const { read } = start();

  expect(await read()).toBe(
    'data: {"status":"writing","isRestarted":false,"keep":0,"add":"null"}\n\n',
  );
});

test("only what is new goes over the line", async () => {
  const { end, read, show } = start();

  await read();
  show({ title: "Mo" });
  expect(await read()).toContain('"keep":0,"add":"{\\"title\\":\\"Mo\\"}"');
  show({ title: "Moon" });
  expect(await read()).toContain('"keep":12,"add":"on\\"}"');
  end(REFUSED);
  expect(await read()).toBe('data: {"status":"refused"}\n\n');
  expect(await read()).toBeNull();
});

test("whoever has heard of a change listens for the next one, and only once", async () => {
  const { countListeners, read, show } = start();

  await read();

  for (const title of ["M", "Mo", "Moon"]) {
    // The stream asks for the next one right after somebody has read.
    await vi.advanceTimersByTimeAsync(0);
    expect(countListeners()).toBe(1);

    show({ title });
    await read();
  }
});

test("a model that shows nothing shows nothing", async () => {
  const { read, show } = start();

  await read();
  show(undefined);
  expect(await read()).toContain('"keep":4,"add":""');
});

test(
  "a model that thinks for long keeps the line open, and nobody counts after the end",
  { timeout: 5_000 },
  async () => {
    const { end, read } = start();

    await read();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await read()).toBe(": still here\n\n");

    end(REFUSED);
    await read();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
  },
);

test("nobody gets a queue of beats", { timeout: 5_000 }, async () => {
  const { read } = start();

  await read();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(await read()).toBe(": still here\n\n");

  const next = read();

  await vi.advanceTimersByTimeAsync(14_000);
  expect(await Promise.race([next, Promise.resolve("nothing")])).toBe(
    "nothing",
  );
});

test("whoever closes the page stops the model", async () => {
  const { isStopped, read, reader } = start();

  await read();
  await reader.cancel();

  expect(isStopped()).toBe(true);
});

test("a prompt with a mistake breaks the line, and the server hears why", async () => {
  const { fail, read } = start();

  await read();

  const next = read();

  fail(new RangeError("a mistake in `write`"));

  await expect(next).rejects.toThrow("a mistake in `write`");
  expect(vi.getTimerCount()).toBe(0);
});
