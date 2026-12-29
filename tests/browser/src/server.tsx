import type { HttpBindings } from "@hono/node-server";
import { Muse, prompt, untrusted } from "@priemskiyyy/muse";
import type { Model, Said } from "@priemskiyyy/muse";
import { hono } from "@priemskiyyy/muse-hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { devtools } from "src/devtools";
import { z } from "zod";

type AppEnv = { Bindings: HttpBindings };

type Line = {
  signal: AbortSignal;
  write: (partial: unknown) => void;
  say: (said: Said) => void;
};

const lines = new Map<string, Line>();
const sockets = new Map<string, HttpBindings["incoming"]["socket"]>();

/** It writes when a test says so, and nobody has to guess how long that takes. */
const slow: Model = {
  price: { in: 1, out: 4 },
  ask: ({ partial, say, signal }) =>
    new Promise((resolve) => {
      const [topic = ""] =
        /topic-\w+/.exec(say.map((part) => JSON.stringify(part)).join()) ?? [];

      lines.set(topic, {
        signal,
        write: (value) => partial?.(value),
        say: resolve,
      });
    }),
};

const muse = new Muse({
  models: { writer: slow },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string().min(1) }),
      output: z.object({ title: z.string(), text: z.string().max(40) }),
      models: ["writer"],
      maxTokens: 100,
      timeout: "30s",
      write: ({ topic }) => [untrusted(topic)],
    }),
  },
});

export const server = hono({
  muse,
  open: ["fact"],
  budget: (context: Context<AppEnv>, { input }) => {
    sockets.set(input.topic, context.env.incoming.socket);

    return { usd: 1 };
  },
});

const COST = { usd: 0.0003, tokens: { in: 100, out: 50 } };

/** What a test does to the model of a question, from outside the page. */
const models = new Hono<AppEnv>()
  .get("/:topic", (context) => {
    const line = lines.get(context.req.param("topic"));

    return context.json({
      isAsked: line !== undefined,
      isStopped: line?.signal.aborted === true,
    });
  })
  .post("/:topic/write", async (context) => {
    lines.get(context.req.param("topic"))?.write(await context.req.json());

    return context.json({});
  })
  .post("/:topic/say", async (context) => {
    lines.get(context.req.param("topic"))?.say({
      status: "said",
      value: await context.req.json(),
      cost: COST,
    });

    return context.json({});
  })
  .post("/:topic/break", (context) => {
    sockets.get(context.req.param("topic"))?.destroy();

    return context.json({});
  });

export const app = new Hono<AppEnv>()
  .route("/muse", server.routes)
  .route("/models", models)
  .route("/devtools", devtools);
