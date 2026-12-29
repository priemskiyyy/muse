import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import type { Embedder, Model, Price } from "@priemskiyyy/muse";
import { ai, aiEmbedder } from "@priemskiyyy/muse-ai";
import { tanstack } from "@priemskiyyy/muse-tanstack";
import { createAnthropicChat } from "@tanstack/ai-anthropic";
import { createOpenaiChat } from "@tanstack/ai-openai";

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

/** What can be asked with the keys that are there. */
export const createLines = ({
  ANTHROPIC_API_KEY,
  OPENAI_API_KEY,
}: NodeJS.ProcessEnv): Line[] => [
  ...(OPENAI_API_KEY ? createOpenAiLines(OPENAI_API_KEY) : []),
  ...(ANTHROPIC_API_KEY ? createAnthropicLines(ANTHROPIC_API_KEY) : []),
];
