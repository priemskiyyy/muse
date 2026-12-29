import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { like } from "src/laws/like.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { createMockModel } from "src/mock/createMockModel";
import type { Failure } from "src/types/Failure";
import type { ServedQuestion } from "src/types/ServedQuestion";
import type { Model } from "src/types/Model";
import { createBudget } from "src/utils/createBudget";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { serve } from "src/utils/serve";
import { toUnavailable } from "src/utils/toUnavailable";
import { expect, test, vi } from "vitest";
import { z } from "zod";

const post = (
  body: unknown,
  { headers = {}, ...options }: RequestInit & { headers?: object } = {},
) =>
  new Request("https://app.test/muse", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
    ...options,
  });

const watch = (body: unknown, options: RequestInit = {}) =>
  post(body, { ...options, headers: { accept: "text/event-stream" } });

const TOPIC = { topic: "space" };

test.each<[Failure, number, string]>([
  ["refused", 422, "refused"],
  ["invalid", 502, "invalid"],
  ["cut off", 502, "cut off"],
  ["too busy", 503, "unavailable"],
])(
  "when every model does %j, a stranger gets %i and learns nothing about us",
  async (how, code, status) => {
    const { backup, muse, writer } = createWorld();

    writer.fail(how);
    backup.fail(how);

    const response = await serve({ muse, open: ["fact"] }).respond(
      post(TOPIC),
      { prompt: "fact" },
    );

    expect(response.status).toBe(code);

    const body: unknown = await response.json();

    expect(body).toMatchObject({ status });
    expect(JSON.stringify(body)).not.toMatch(
      /cost|usd|writer|backup|issues|attempts/,
    );
  },
);

test("a good answer has the data and nothing else, and nobody keeps it", async () => {
  const { muse, writer } = createWorld();

  writer.say(MOON);

  const response = await serve({ muse, open: ["fact"] }).respond(post(TOPIC), {
    prompt: "fact",
  });

  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ status: "done", data: MOON });
});

test("whoever is told to come again hears when, also in the header", async () => {
  const { backup, muse, writer } = createWorld();

  writer.fail("too busy");
  backup.fail("too busy");

  const response = await serve({ muse, open: ["fact"] }).respond(post(TOPIC), {
    prompt: "fact",
  });

  const body: unknown = await response.json();

  expect(body).toEqual({ status: "unavailable", again: { in: "60s" } });
  expect(response.headers.get("retry-after")).toBe("60");
});

test("a provider that wants to be asked again at once is asked after a second", async () => {
  const { muse } = createWorld();

  const model: Model = {
    price: null,
    ask: async () => toUnavailable({ status: 503, retryAfter: "0" }),
  };

  const { fact } = muse.prompts;
  const { most: _, ...cheap } = fact;

  const server = serve({
    muse: new Muse({
      models: { writer: model, backup: model },
      prompts: { fact: cheap },
    }),
    open: ["fact"],
  });

  const response = await server.respond(post(TOPIC), { prompt: "fact" });

  expect(response.headers.get("retry-after")).toBe("1");
});

test.each(["cut", "poem", "constructor", "__proto__", ""])(
  "a prompt that is not open does not exist: %j",
  async (name) => {
    const { muse, writer } = createWorld();
    const server = serve({ muse, open: ["fact"] });

    expect(Object.keys(server.prompts)).toEqual(["fact"]);

    const response = await server.respond(post("scene"), { prompt: name });

    expect(response.status).toBe(404);
    expect(writer.asked).toHaveLength(0);
  },
);

test("only a POST asks", async () => {
  const { muse, writer } = createWorld();

  const response = await serve({ muse, open: ["fact"] }).respond(
    new Request("https://app.test/muse/fact"),
    { prompt: "fact" },
  );

  expect(response.status).toBe(404);
  expect(writer.asked).toHaveLength(0);
});

test.each([
  ["no JSON", post("{oops"), "Send JSON"],
  [
    "nothing at all",
    new Request("https://app.test/muse", { method: "POST" }),
    "Send JSON",
  ],
  // A form of another page could send this with the cookies of your user.
  [
    "JSON that a form sent",
    post(TOPIC, { headers: { "content-type": "text/plain" } }),
    "content-type",
  ],
  ["something without a topic", post({}), "topic"],
])("%s is refused before anybody is asked", async (_, request, issue) => {
  const { muse, writer } = createWorld();
  const budget = vi.fn(() => ({ usd: 1 }));

  const response = await serve({ muse, open: ["fact"], budget }).respond(
    request,
    { prompt: "fact" },
  );

  expect(response.status).toBe(400);
  expect(await response.text()).toContain(issue);
  expect(writer.asked).toHaveLength(0);
  expect(budget).not.toHaveBeenCalled();
});

test("the budget is chosen for each question, by whoever asks", async () => {
  const { muse, writer } = createWorld();
  const own = createBudget({ usd: 1 });

  const choose = vi.fn(
    (user: { plan: string }, _: ServedQuestion<typeof muse.prompts>) => {
      if (user.plan === "free") {
        return { usd: 0.000_001 };
      }

      return own;
    },
  );

  const server = serve({ muse, open: ["fact"], budget: choose });

  const poor = await server.respond(post(TOPIC), {
    prompt: "fact",
    context: { plan: "free" },
  });

  expect(poor.status).toBe(402);
  expect(await poor.json()).toEqual({ status: "too expensive" });
  expect(writer.asked).toHaveLength(0);

  writer.say(MOON);

  await server.respond(post(TOPIC), {
    prompt: "fact",
    context: { plan: "pro" },
  });

  expect(own.spent()).toBeGreaterThan(0);
  expect(choose).toHaveBeenLastCalledWith(
    { plan: "pro" },
    { prompt: "fact", input: TOPIC },
  );
});

test("an answer that is kept is paid once, and whoever comes too early hears when to come again", async () => {
  const { muse, writer } = createWorld({ store: createMemoryStore() });

  const server = serve({
    muse,
    open: ["fact"],
    for: (_, { input }) => input.topic,
  });

  expect(server.keeps).toBe(true);
  writer.say(MOON);

  // It does not grow, so there is nothing to watch.
  for (const request of [post(TOPIC), watch(TOPIC)]) {
    const response = await server.respond(request, { prompt: "fact" });

    expect(await response.json()).toEqual({ status: "done", data: MOON });
  }

  expect(writer.asked).toHaveLength(1);
});

test("nobody makes it another question for all others with a field of their own", async () => {
  const { muse, writer } = createWorld({ store: createMemoryStore() });

  const server = serve({
    muse,
    open: ["fact"],
    for: (_, question) => {
      expect(question.input).toEqual(TOPIC);

      return question.input.topic;
    },
  });

  writer.say(MOON);

  for (const body of [{ ...TOPIC, extra: 1 }, TOPIC]) {
    const response = await server.respond(post(body), { prompt: "fact" });

    expect(await response.json()).toEqual({ status: "done", data: MOON });
  }

  expect(writer.asked).toHaveLength(1);
});

test("a body that somebody has read before is a mistake of the program, and not of the stranger", async () => {
  const { muse } = createWorld();
  const request = post(TOPIC);

  await request.json();

  await expect(
    serve({ muse, open: ["fact"] }).respond(request, { prompt: "fact" }),
  ).rejects.toThrow("request.clone()");
});

test("another server with the same question is a conflict", async () => {
  const store = createMemoryStore();
  const first = createWorld({ store });
  const second = createWorld({ store });

  const options: { open: ["fact"]; for: () => string } = {
    open: ["fact"],
    for: () => "1",
  };

  const gate = createGate();

  first.writer.say(MOON, { after: gate.opened });

  const answer = serve({ muse: first.muse, ...options }).respond(post(TOPIC), {
    prompt: "fact",
  });

  await waitForQuestion(first.writer);

  const early = await serve({ muse: second.muse, ...options }).respond(
    post(TOPIC),
    { prompt: "fact" },
  );

  gate.open();
  await answer;

  expect(early.status).toBe(409);
  expect(Number(early.headers.get("retry-after"))).toBeGreaterThan(0);

  const wait = like(/^[1-9]\d*s$/);

  expect(await early.json()).toEqual({
    status: "running",
    again: { in: wait },
  });
});

test("whoever leaves stops the model, and the next one is not asked", async () => {
  const { backup, muse, writer } = createWorld();
  const server = serve({ muse, open: ["fact"] });

  writer.fail("silent");
  backup.say(MOON);

  const stop = new AbortController();
  const { signal } = stop;

  const asked = server.respond(post(TOPIC, { signal }), { prompt: "fact" });

  await waitForQuestion(writer);
  stop.abort();

  expect((await asked).status).toBe(499);
  expect(writer.asked[0]?.signal.aborted).toBe(true);
  expect(backup.asked).toHaveLength(0);
});

test("whoever leaves a question that is kept stops it, too", async () => {
  const { muse, writer } = createWorld({ store: createMemoryStore() });
  const server = serve({ muse, open: ["fact"], for: () => "1" });
  const stop = new AbortController();

  writer.fail("silent");

  const asked = server.respond(post(TOPIC, { signal: stop.signal }), {
    prompt: "fact",
  });

  await waitForQuestion(writer);
  stop.abort();

  expect((await asked).status).toBe(499);
});

test("a budget may take a moment to find", async () => {
  const { muse, writer } = createWorld();
  const own = createBudget({ usd: 1 });

  writer.say(MOON);

  await serve({ muse, open: ["fact"], budget: async () => own }).respond(
    post(TOPIC),
    { prompt: "fact" },
  );

  expect(own.spent()).toBeGreaterThan(0);
});

test("a schema that changes the input runs once for Muse, whatever it makes of it", async () => {
  const writer = createMockModel();

  const muse = new Muse({
    models: { writer: writer.model },
    prompts: {
      length: prompt({
        input: z.string().transform((text) => text.length),
        output: z.object({ text: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        write: (length) => `A word with ${length.toFixed()} letters`,
      }),
    },
  });

  writer.say({ text: "space" });

  const response = await serve({ muse, open: ["length"] }).respond(
    post('"Earth"'),
    { prompt: "length" },
  );

  expect(await response.json()).toEqual({
    status: "done",
    data: { text: "space" },
  });
});

test("nobody on the way keeps the events or waits until there are more of them", async () => {
  const { muse, writer } = createWorld();

  writer.say(MOON);

  const { headers } = await serve({ muse, open: ["fact"] }).respond(
    watch(TOPIC),
    { prompt: "fact" },
  );

  expect(headers.get("content-type")).toBe("text/event-stream");
  expect(headers.get("cache-control")).toBe("no-store, no-transform");
  expect(headers.get("x-accel-buffering")).toBe("no");
});
