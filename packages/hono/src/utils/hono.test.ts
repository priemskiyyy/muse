import { createClient } from "@priemskiyyy/muse/client";
import { attack } from "@priemskiyyy/muse/testing";
import { Hono } from "hono";
import type { Context, Env, MiddlewareHandler } from "hono";
import { createApp } from "src/utils/createApp.fixture";
import { hono } from "src/utils/hono";
import { listen } from "src/utils/listen.fixture";
import { expect, test } from "vitest";

const MOON = { title: "Moon", text: "It drifts away." };
const TOPIC = { topic: "space" };

test("a page asks over a real line, and sees it grow", async () => {
  const { muse, writer } = createApp();
  const server = hono({ muse, open: ["fact"] });
  const url = await listen(new Hono().route("/muse", server.routes));
  const { ask, stream } = createClient<typeof server>({ url: `${url}/muse` });

  writer.say(MOON);
  expect(await ask.fact(TOPIC)).toEqual({ status: "done", data: MOON });

  writer.say(MOON);

  const run = stream.fact(TOPIC);
  const seen = new Set<string>();

  run.subscribe(() => seen.add(run.get().status));

  expect(await run.answer).toEqual({ status: "done", data: MOON });
  expect([...seen]).toEqual(["writing", "done"]);
});

test("a closed page stops the model, on a real line, watched or not", async () => {
  const { backup, muse, writer } = createApp();
  const server = hono({ muse, open: ["fact"] });
  const url = await listen(new Hono().route("/muse", server.routes));
  const { ask, stream } = createClient<typeof server>({ url: `${url}/muse` });

  backup.say(MOON);

  for (const start of [ask.fact, stream.fact]) {
    const { length } = writer.asked;
    const page = new AbortController();

    writer.fail("silent");

    const started = start(TOPIC, { signal: page.signal });

    await expect.poll(() => writer.asked).toHaveLength(length + 1);
    page.abort();
    await expect.poll(() => writer.asked[length]?.signal.aborted).toBe(true);
    await started;
  }

  expect(backup.asked).toHaveLength(0);
});

test("the route gives the same verdict as `muse.ask`, whatever the models do wrong", async () => {
  const { muse } = createApp();

  const problems = await attack({
    muse,
    good: { fact: MOON },
    run: async (played) => {
      const server = hono({ muse: played, open: ["fact"] });

      const { ask } = createClient<typeof server>({
        url: "",
        fetch: async (url, options) => server.routes.request(url, options),
      });

      const home = await played.ask.fact(TOPIC);

      expect(await ask.fact(TOPIC)).toMatchObject({ status: home.status });
    },
  });

  expect(problems).toEqual([]);
});

test("the budget knows who asks, and the app says who may", async () => {
  type AppEnv = { Variables: { plan: string } };

  const { muse, writer } = createApp();

  const server = hono({
    muse,
    open: ["fact"],
    budget: (context: Context<AppEnv, string>, question) => {
      expect(question).toEqual({ prompt: "fact", input: TOPIC });

      return { usd: context.get("plan") === "free" ? 0.000_001 : 1 };
    },
  });

  const findPlan: MiddlewareHandler<AppEnv, string> = async (context, next) => {
    const plan = context.req.header("authorization");

    if (plan === undefined) {
      return context.text("Who are you?", 401);
    }

    context.set("plan", plan);

    return next();
  };

  const app = new Hono<AppEnv>()
    .use("/muse/*", findPlan)
    .route("/muse", server.routes);

  const connect = (headers: { [name: string]: string }) =>
    createClient<typeof server>({
      url: "/muse",
      fetch: async (url, options) =>
        app.request(url, {
          ...options,
          headers: { ...options.headers, ...headers },
        }),
    });

  writer.say(MOON);

  expect(await connect({}).ask.fact(TOPIC)).toMatchObject({
    status: "unavailable",
    code: "401",
  });
  expect(await connect({ authorization: "free" }).ask.fact(TOPIC)).toEqual({
    status: "too expensive",
  });
  expect(await connect({ authorization: "pro" }).ask.fact(TOPIC)).toEqual({
    status: "done",
    data: MOON,
  });
});

test("something before the route may read the question, too", async () => {
  const { muse, writer } = createApp();
  const server = hono({ muse, open: ["fact"] });
  const topics: unknown[] = [];

  const read: MiddlewareHandler<Env, string> = async (context, next) => {
    const topic: unknown = await context.req.json();

    topics.push(topic);

    return next();
  };

  const app = new Hono().use("/muse/*", read).route("/muse", server.routes);

  const { ask, stream } = createClient<typeof server>({
    url: "/muse",
    fetch: async (url, options) => app.request(url, options),
  });

  writer.say(MOON);

  expect(await ask.fact(TOPIC)).toEqual({ status: "done", data: MOON });

  writer.fail("silent");

  const run = stream.fact(TOPIC);

  await expect.poll(() => writer.asked).toHaveLength(2);
  run.stop();
  await expect.poll(() => writer.asked[1]?.signal.aborted).toBe(true);
  expect(topics).toEqual([TOPIC, TOPIC]);
});

test("a prompt that is not open is not there, and Hono says no to everything else", async () => {
  const { muse, writer } = createApp();
  const { routes } = hono({ muse, open: ["fact"], for: () => "1" });

  for (const { method, path } of [
    { path: "/own", method: "POST" },
    { path: "/constructor", method: "POST" },
    { path: "/", method: "POST" },
    { path: "/fact", method: "GET" },
  ]) {
    const response = await routes.request(path, { method });

    expect(response.status).toBe(404);
  }

  expect(writer.asked).toHaveLength(0);
});
