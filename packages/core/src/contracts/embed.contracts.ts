import { prompts } from "src/laws/prompts.fixture";
import { createMockEmbedder, createMockModel } from "src/mock";
import { attack, createTestMuse } from "src/testing";
import { findRepeats, Muse, prompt } from "src/index";
import type { Embedder, Model, Models, Prompts } from "src/index";
import { match } from "ts-pattern";
import { z } from "zod";

declare const signal: AbortSignal;
declare const maybeSignal: AbortSignal | undefined;
declare const texts: string[];
declare const anyMuse: Muse<Models, Prompts>;

const { model: writer } = createMockModel();
const { model: small } = createMockEmbedder();

const models = { writer, backup: writer, small, large: small };
const muse = new Muse({ models, prompts });

const readPair = async () =>
  match(
    await muse.embed(["The moon", "A bee"], {
      models: ["small", "large"],
      most: { usd: 0.001 },
      timeout: "5s",
    }),
  )
    .with({ status: "done" }, ({ data: [moon, bee], model }) => ({
      sum: moon.length + bee.length,
      isSmall: model === "small",
    }))
    .with({ status: "too expensive" }, ({ because }) => because.trim())
    .with({ status: "unavailable" }, ({ again }) => again.in)
    .exhaustive();

const readStopped = async () => {
  for (const one of [
    await muse.embed(texts, { models: ["small"], signal }),
    await muse.embed(texts, { models: ["small"], signal: maybeSignal }),
  ]) {
    if (one.status === "stopped") {
      return one.cost.usd;
    }
  }

  return null;
};

const readMany = async () => {
  const answer = await muse.budget({ usd: 1 }).embed(texts, {
    models: ["small"],
  });

  if (answer.status !== "done") {
    return [];
  }

  return findRepeats(answer.data, { from: 0.9 }).map(({ of }) => of);
};

export const reads = [readPair, readStopped, readMany];

export const wide: Muse<Models, typeof prompts> = muse;
await anyMuse.embed(texts, { models: ["whoever"] });
createTestMuse(muse).models.small.fail("offline");
createTestMuse(muse).models.writer.say(null);

export const lengths: Embedder = {
  price: null,
  embed: async ({ texts: list }) => ({
    status: "said",
    vectors: list.map(({ length }) => [length]),
    cost: { usd: null, tokens: null },
  }),
};

await attack({
  muse: new Muse({
    models,
    prompts: { cut: prompts.cut },
  }),
  good: { cut: "keep" },
  run: ({ embed }) => embed(["a"], { models: ["large"] }),
});

// @ts-expect-error a writer makes no vectors
await muse.embed(texts, { models: ["writer"] });

// @ts-expect-error nobody would be asked
await muse.embed(texts, { models: [] });

// @ts-expect-error somebody has to be asked
await muse.embed(texts);

// @ts-expect-error one text is a list of one
await muse.embed("The moon", { models: ["small"] });

// @ts-expect-error a misspelled limit is none
await muse.embed(texts, { models: ["small"], mots: { usd: 1 } });

// @ts-expect-error vectors are not kept
await muse.embed(texts, { models: ["small"], for: "1" });

const answer = await muse.embed(texts, { models: ["small"] });

// @ts-expect-error nobody can stop it, so it is never stopped
export const cannotStop = answer.status === "stopped";

// @ts-expect-error no schema looks at a vector
export const cannotBeInvalid = answer.status === "invalid";

const two = await muse.embed(["a", "b"], { models: ["small"] });

// @ts-expect-error two texts have two vectors, and no third one
export const third = two.status === "done" ? two.data[2] : null;

const wrong = prompt({
  input: z.string(),
  output: z.string(),
  models: ["small"],
  maxTokens: 1,
  write: (text) => text,
});

// @ts-expect-error an embedder answers no prompt
new Muse({ models, prompts: { wrong } });

// @ts-expect-error a test cannot tell a writer to be an embedder
createTestMuse(muse).models.small.say(null);

const none = new Muse({ models: { writer }, prompts: {} });

// @ts-expect-error there is no embedder
await none.embed(texts, { models: ["writer"] });

// @ts-expect-error an embedder writes nothing, so nobody has to say what that costs
export const priced: Embedder["price"] = { in: 1, out: 1 };

// @ts-expect-error and it is no model
export const model: Model = small;
