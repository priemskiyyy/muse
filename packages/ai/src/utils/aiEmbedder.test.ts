import { APICallError } from "@ai-sdk/provider";
import type { EmbeddingModelV4CallOptions } from "@ai-sdk/provider";
import { testEmbedder } from "@priemskiyyy/muse/testing";
import type { EmbedderScene } from "@priemskiyyy/muse/testing";
import { registerTelemetry } from "ai";
import { MockEmbeddingModelV4 } from "ai/test";
import { aiEmbedder } from "src/utils/aiEmbedder";
import { expect, test, vi } from "vitest";

const refuse = (statusCode?: number) =>
  new APICallError({
    message: "The moon drifts away",
    url: "https://provider.test",
    requestBodyValues: {},
    ...(statusCode === undefined ? {} : { statusCode }),
  });

const waitForStop = ({ abortSignal }: EmbeddingModelV4CallOptions) =>
  new Promise<never>((_, reject) => {
    abortSignal?.addEventListener("abort", () => {
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

type Act = (
  request: EmbeddingModelV4CallOptions,
  index: number,
) => Promise<{ vectors: number[][]; tokens: number | null }>;

const createProvider = (act: Act, { most }: { most: number }) => {
  const requests: EmbeddingModelV4CallOptions[] = [];

  const model = new MockEmbeddingModelV4({
    maxEmbeddingsPerCall: most,
    supportsParallelCalls: true,
    doEmbed: async (request) => {
      requests.push(request);

      const { tokens, vectors } = await act(request, requests.length - 1);

      return {
        embeddings: vectors,
        warnings: [],
        ...(tokens === null ? {} : { usage: { tokens } }),
      };
    },
  });

  return { model, requests };
};

const play = ({ does, toVector, tokens }: EmbedderScene): Act => {
  const fail = (error: unknown) => () => Promise.reject(error);

  const acts: { [Does in EmbedderScene["does"]]: Act } = {
    said: async ({ values }) => ({ vectors: values.map(toVector), tokens }),
    "too busy": fail(refuse(429)),
    offline: fail(refuse()),
    broken: fail(refuse(500)),
    silent: waitForStop,
  };

  return acts[does];
};

testEmbedder({
  name: "the AI SDK",
  test,
  create: (scene, { price }) => {
    const { model, requests } = createProvider(play(scene), {
      most: 100,
    });

    return {
      model: aiEmbedder({ model, price }),
      asked: () => requests,
      isStopped: () =>
        requests.every(({ abortSignal }) => abortSignal?.aborted === true),
    };
  },
});

const { signal } = new AbortController();
const TEXTS = ["The moon drifts away", "Bees dance", "The moon is leaving"];
const UNKNOWN = { usd: null, tokens: null };

const good: Act = async ({ values }) => ({
  vectors: values.map(({ length }) => [length]),
  tokens: 100,
});

test("a provider that takes two texts at a time is asked twice, and both are paid", async () => {
  const { model, requests } = createProvider(good, { most: 2 });
  const { embed } = aiEmbedder({ model, price: { in: 1 } });

  expect(await embed({ texts: TEXTS, signal })).toEqual({
    status: "said",
    vectors: TEXTS.map(({ length }) => [length]),
    cost: { usd: 0.0002, tokens: { in: 200, out: 0 } },
  });
  expect(requests).toHaveLength(2);
});

test("when one of several requests fails, the other one may have been paid", async () => {
  const { model } = createProvider(
    async (request, index) => {
      if (index === 1) {
        throw refuse(429);
      }

      return good(request, index);
    },
    { most: 2 },
  );

  const { embed } = aiEmbedder({ model, price: { in: 1 } });

  expect(await embed({ texts: TEXTS, signal })).toMatchObject({
    status: "unavailable",
    because: "too busy",
    cost: UNKNOWN,
  });
});

test("one that is too busy for the only request has taken nothing", async () => {
  const { model } = createProvider(() => Promise.reject(refuse(429)), {
    most: 100,
  });

  const { embed } = aiEmbedder({ model, price: { in: 1 } });

  expect(await embed({ texts: TEXTS, signal })).toMatchObject({
    because: "too busy",
    cost: { usd: 0 },
  });
});

test("a provider that does not say how much was used is one whose cost nobody knows", async () => {
  const { model } = createProvider(
    async () => ({ vectors: [[1]], tokens: null }),
    { most: 100 },
  );

  const { embed } = aiEmbedder({ model, price: { in: 1 } });

  expect(await embed({ texts: ["moon"], signal })).toMatchObject({
    status: "said",
    cost: UNKNOWN,
  });
});

test("too few vectors are no answer, and nobody knows what they cost", async () => {
  const { model } = createProvider(
    async () => ({ vectors: [[1]], tokens: 100 }),
    { most: 100 },
  );

  const { embed } = aiEmbedder({ model, price: { in: 1 } });

  expect(await embed({ texts: TEXTS, signal })).toMatchObject({
    status: "unavailable",
    because: "broken",
    cost: UNKNOWN,
  });
});

test("a telemetry gets no text and no vector", async () => {
  const seen = vi.fn();

  registerTelemetry({
    onStart: seen,
    onEmbedStart: seen,
    onEmbedEnd: seen,
    onEnd: seen,
  });

  const { model } = createProvider(good, { most: 100 });

  await aiEmbedder({ model, price: null }).embed({ texts: TEXTS, signal });
  expect(seen).toHaveBeenCalled();
  expect(JSON.stringify(seen.mock.calls)).not.toContain("moon");
});
