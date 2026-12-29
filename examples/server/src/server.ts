import { Muse, prompt, toUnavailable } from "@priemskiyyy/muse";
import type { Cost, Model, Question } from "@priemskiyyy/muse";
import { hono } from "@priemskiyyy/muse-hono";
import { createMemoryStore } from "@priemskiyyy/muse/mock";
import { Hono } from "hono";
import { contextStorage, tryGetContext } from "hono/context-storage";
import { z } from "zod";

type AppEnv = { Variables: { number: number } };

/** A hundred words, so at five a second it takes 20 seconds. */
const WORDS =
  "The sea was quiet that morning, and the boat lay on the sand as if it had never been out. Mira pushed it into the water all the same. She had a lamp, a loaf of bread and a letter that nobody had opened. Behind the rocks the wind came up, and the island grew small, and then it was gone. When it got dark she lit the lamp. Far away somebody lit one, too. She rowed until her hands were sore, and the other light did the same. In the middle they met, and the letter was for him.".split(
    " ",
  );

const FREE: Cost = { usd: 0, tokens: { in: 0, out: 0 } };

/** One line with the time, the number of the request and the system that sent it. */
const log = (text: string) => {
  const context = tryGetContext<AppEnv>();
  const [system = "?"] = context?.req.header("user-agent")?.split(" ") ?? [];
  const who = context === undefined ? "" : `#${context.var.number} ${system} `;

  const time = new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });

  console.info(`${time} ${who}${text}`);
};

const sleep = (time: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, time);
  });

const writeWords = async (
  { partial, prompt: name, signal }: Question,
  most: number,
) => {
  log(`${name}: the model begins`);

  for (let count = 1; count <= most; count += 1) {
    await sleep(200);

    if (signal.aborted) {
      log(`${name}: the model has stopped after ${count - 1} words`);

      return;
    }

    partial?.({ text: WORDS.slice(0, count).join(" ") });

    if (count % 5 === 0) {
      log(`${name}: ${count} words`);
    }
  }
};

const play = (ask: Model["ask"]): Model => ({ price: { in: 0, out: 0 }, ask });

const models = {
  writer: play(async (question) => {
    await writeWords(question, WORDS.length);

    return { status: "said", value: { text: WORDS.join(" ") }, cost: FREE };
  }),
  broken: play(async (question) => {
    await writeWords(question, 25);

    return toUnavailable({ status: 503 });
  }),
  silent: play(({ prompt: name }) => {
    log(`${name}: the model hears the question and says nothing`);

    return new Promise(() => {});
  }),
  quick: play(async () => ({
    status: "said",
    value: { text: WORDS.join(" ") },
    cost: FREE,
  })),
};

const tell = (model: keyof typeof models) =>
  prompt({
    input: z.object({}),
    output: z.object({ text: z.string() }),
    models: [model],
    maxTokens: 400,
    timeout: "30s",
    write: () => "Tell me a story about the sea",
  });

export const muse = new Muse({
  models,
  prompts: {
    story: tell("writer"),
    broken: tell("broken"),
    silent: tell("silent"),
    kept: tell("quick"),
  },
  store: createMemoryStore(),
});

const describeEnd = ({
  attempts,
  status,
  store,
}: ReturnType<typeof muse.diagnostics.get>[number]) => {
  if (status === "stopped") {
    return "stopped, the line to the phone is closed";
  }

  if (store === "found") {
    return `${status}, from the store`;
  }

  const last = attempts.at(-1);

  if (last?.status === "unavailable") {
    return `${status}, the model was ${last.because}`;
  }

  return status;
};

muse.diagnostics.subscribe(() => {
  const last = muse.diagnostics.get().at(-1);

  if (last !== undefined) {
    const seconds = (last.took / 1000).toFixed(1);

    log(`${last.prompt}: ${describeEnd(last)}, after ${seconds} s`);
  }
});

export const growing = hono({ muse, open: ["story", "broken", "silent"] });

export const keeping = hono({ muse, open: ["kept"], for: () => "the sea" });

let count = 0;

// Nobody has to log in, and nobody counts how often they ask. That is fine for a model that costs nothing, and for no other one.
export const app = new Hono<AppEnv>()
  .use(contextStorage(), async (context, next) => {
    count += 1;
    context.set("number", count);
    log(`asks ${context.req.path}`);

    await next();
  })
  .route("/muse", growing.routes)
  .route("/kept", keeping.routes);
