import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { HTTPClient } from "@openrouter/sdk";
import type { Embedder, Model, Price } from "@priemskiyyy/muse";
import { ai, aiEmbedder } from "@priemskiyyy/muse-ai";
import { tanstack } from "@priemskiyyy/muse-tanstack";
import { createAnthropicChat } from "@tanstack/ai-anthropic";
import { createOpenaiChat } from "@tanstack/ai-openai";
import { createOpenRouterText } from "@tanstack/ai-openrouter";
import { fetchFree } from "src/fetchFree.fixture";

/** One model through one SDK, beside a name that the provider does not know. */
export type Line = {
  name: string;
  writer: Model;
  nobody: Model;
  embedder?: Embedder;
};

// Look these up before you believe a bill. A price that is too high here only stops earlier.
const MINI: Price = { in: 0.25, out: 2, image: 0.01 };

const HAIKU: Price = {
  in: 0.1,
  out: 0.5,
  cache: { read: 0.01, write: 0.125 },
  image: 0.01,
};

const OPUS: Price = {
  in: 4,
  out: 20,
  cache: { read: 0.2, write: 5 },
  image: 0.05,
};

/** Both see pictures and call tools. Look for others on https://openrouter.ai/models?max_price=0 when one of them is gone. */
const FREE_MODELS: (
  "nvidia/nemotron-3.5-super-vl:free" | "particle-ai/particle-1:free"
)[] = ["nvidia/nemotron-3.5-super-vl:free", "particle-ai/particle-1:free"];

const createOpenAiLines = (apiKey: string): Line[] => {
  const openai = createOpenAI({ apiKey });

  const nobody = ai({ model: openai("nobody-has-this-model"), price: MINI });

  return [
    {
      name: "gpt-5-mini, AI SDK",
      writer: ai({ model: openai("gpt-5-mini"), price: MINI }),
      nobody,
      embedder: aiEmbedder({
        model: openai.embedding("text-embedding-3-small"),
        price: { in: 0.02 },
      }),
    },
    {
      name: "gpt-5-mini, TanStack AI",
      writer: tanstack({
        adapter: createOpenaiChat("gpt-5-mini", apiKey),
        price: MINI,
      }),
      nobody,
    },
  ];
};

const createAnthropicLines = (apiKey: string): Line[] => {
  // Some machines point `ANTHROPIC_BASE_URL` to something else.
  const url = "https://api.anthropic.com";
  const anthropic = createAnthropic({ apiKey, baseURL: `${url}/v1` });

  const nobody = ai({ model: anthropic("nobody-has-this-model"), price: OPUS });

  return [
    {
      name: "claude-haiku-5-5, AI SDK",
      writer: ai({ model: anthropic("claude-haiku-5-5"), price: HAIKU }),
      nobody,
    },
    {
      name: "claude-haiku-5-5, TanStack AI",
      writer: tanstack({
        adapter: createAnthropicChat("claude-haiku-5-5", apiKey, {
          baseURL: url,
        }),
        price: HAIKU,
      }),
      nobody,
    },
    {
      name: "claude-opus-5-6, AI SDK",
      writer: ai({ model: anthropic("claude-opus-5-6"), price: OPUS }),
      nobody,
    },
  ];
};

const FREE: Price = { in: 0, out: 0, image: 0 };

/** Only models that cost nothing. `fetchFree` throws before it asks another one. */
const createOpenRouterLines = (apiKey: string): Line[] => {
  const openrouter = createOpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    fetch: fetchFree,
  });

  const nobody = ai({
    model: openrouter.chat("nobody/has-this-model:free"),
    price: FREE,
  });

  const embedder = aiEmbedder({
    model: openrouter.embedding("nvidia/nemotron-3.5-embed-8b:free"),
    price: { in: 0 },
  });

  return FREE_MODELS.flatMap((model) => [
    {
      name: `${model}, AI SDK`,
      writer: ai({ model: openrouter.chat(model), price: FREE }),
      nobody,
      embedder,
    },
    {
      name: `${model}, TanStack AI`,
      writer: tanstack({
        adapter: createOpenRouterText(model, apiKey, {
          httpClient: new HTTPClient({ fetcher: fetchFree }),
        }),
        price: FREE,
      }),
      nobody,
    },
  ]);
};

/** What can be asked with the keys that are there. */
export const createLines = ({
  ANTHROPIC_API_KEY,
  OPENAI_API_KEY,
  OPENROUTER_API_KEY,
}: NodeJS.ProcessEnv): Line[] => [
  ...(OPENAI_API_KEY ? createOpenAiLines(OPENAI_API_KEY) : []),
  ...(ANTHROPIC_API_KEY ? createAnthropicLines(ANTHROPIC_API_KEY) : []),
  ...(OPENROUTER_API_KEY ? createOpenRouterLines(OPENROUTER_API_KEY) : []),
];
