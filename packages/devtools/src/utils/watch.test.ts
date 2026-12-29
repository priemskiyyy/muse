import { createDiagnostic, createWatched } from "src/testing/openPanel.fixture";
import { watch } from "src/utils/watch";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.useRealTimers();
});

const REQUEST = new Request("http://localhost/muse-devtools");

const open = async (respond: ReturnType<typeof watch>) => {
  const response = await respond(REQUEST);

  if (response.body === null) {
    throw new Error("it says nothing");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  return {
    response,
    leave: () => reader.cancel(),
    read: async () => decoder.decode((await reader.read()).value),
    readEnd: async () => (await reader.read()).done,
  };
};

const allow = () => true;
const say = (list: unknown) => `data: ${JSON.stringify(list)}\n\n`;

test("whoever is not allowed learns nothing, not even that it is here", async () => {
  const { count, muse } = createWatched(createDiagnostic());
  const asked: Request[] = [];

  const respond = watch({
    muse,
    allow: async (request) => {
      asked.push(request);

      return false;
    },
  });

  const response = await respond(REQUEST);

  expect(response.status).toBe(404);
  expect(await response.text()).toBe("Not found");
  expect(asked).toEqual([REQUEST]);
  expect(count()).toBe(0);
});

test("it says all that is there, and all again after every question", async () => {
  const [first, second] = [
    createDiagnostic(),
    createDiagnostic({ prompt: "cut" }),
  ];

  const { add, muse } = createWatched(first);
  const { leave, read, response } = await open(watch({ muse, allow }));

  expect(response.headers.get("content-type")).toBe("text/event-stream");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await read()).toBe(say([first]));

  const next = read();

  add(second);
  expect(await next).toBe(say([first, second]));
  await leave();
});

test("whoever reads slowly gets the newest list, and no queue of old ones", async () => {
  const { add, count, muse } = createWatched();
  const { leave, read } = await open(watch({ muse, allow }));

  expect(await read()).toBe(say([]));

  // It waits for the next question now, and nobody reads while three come.
  await expect.poll(count).toBe(1);

  const three = [1, 2, 3].map((at) => createDiagnostic({ at }));

  for (const one of three) {
    add(one);
    await Promise.resolve();
  }

  expect(await read()).toBe(say(three.slice(0, 1)));
  expect(await read()).toBe(say(three));
  await leave();
});

test("whoever leaves at once was never waited for", async () => {
  const { count, muse } = createWatched();
  const { leave } = await open(watch({ muse, allow }));

  await leave();
  expect(count()).toBe(0);
});

test("a silent line says that it is there, and whoever leaves is forgotten", async () => {
  vi.useFakeTimers();

  const { count, muse } = createWatched();
  const { leave, read } = await open(watch({ muse, allow }));

  await read();
  await vi.waitFor(() => expect(count()).toBe(1));

  const next = read();

  await vi.advanceTimersByTimeAsync(15_000);
  expect(await next).toBe("event: beat\ndata: still here\n\n");

  await leave();
  expect(count()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test("somebody who does not read hears no beats of the last hour", async () => {
  vi.useFakeTimers();

  const { add, count, muse } = createWatched();
  const { leave, read } = await open(watch({ muse, allow }));

  await vi.advanceTimersByTimeAsync(3_600_000);
  expect(await read()).toBe(say([]));

  await vi.waitFor(() => expect(count()).toBe(1));
  add(createDiagnostic());
  expect(await read()).toBe(say([createDiagnostic()]));
  await leave();
});

test("whoever may not see it any more hears nothing more", async () => {
  vi.useFakeTimers();

  const { add, count, muse } = createWatched();
  let isInTeam = true;

  const { read, readEnd } = await open(watch({ muse, allow: () => isInTeam }));

  await read();
  await vi.waitFor(() => expect(count()).toBe(1));
  isInTeam = false;

  const end = readEnd();

  await vi.advanceTimersByTimeAsync(15_000);
  expect(await end).toBe(true);

  add(createDiagnostic());
  expect(count()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test("a session that nobody can look up ends the line, too", async () => {
  vi.useFakeTimers();

  const { count, muse } = createWatched();
  const allow = vi.fn(() => Promise.resolve(true));
  const { read } = await open(watch({ muse, allow }));

  await read();
  allow.mockRejectedValue(new Error("the database is away"));

  const next = read();

  // It is told at once, and not when somebody waits for it.
  const end = expect(next).rejects.toThrow("the database is away");

  await vi.advanceTimersByTimeAsync(15_000);
  await end;
  expect(count()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});
