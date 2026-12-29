// The two adapters, each with the mock that its own SDK has for tests.
import assert from "node:assert/strict";
import { Muse, prompt, say } from "@priemskiyyy/muse";
import { ai } from "@priemskiyyy/muse-ai";
import { tanstack } from "@priemskiyyy/muse-tanstack";
import { fakeText } from "@tanstack/ai/testing";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";

const busy = new MockLanguageModelV4({
  doGenerate: async () => ({
    content: [],
    finishReason: { unified: "content-filter", raw: undefined },
    usage: {
      inputTokens: {
        total: 100,
        noCache: undefined,
        cacheRead: undefined,
        cacheWrite: undefined,
      },
      outputTokens: { total: 0, text: undefined, reasoning: undefined },
    },
    warnings: [],
  }),
});

const adapter = fakeText();

adapter.setResponses([{ text: '{"title":"Moon"}' }]);

export const muse = new Muse({
  models: {
    writer: ai({ model: busy, price: { in: 1, out: 4 } }),
    backup: tanstack({
      adapter,
      price: { in: 1, out: 4 },
      limit: (tokens) => ({ max_tokens: tokens }),
    }),
  },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string() }),
      output: z.object({ title: z.string() }),
      models: ["writer", "backup"],
      maxTokens: 100,
      write: ({ topic }) => [say(`A fact about ${topic}`)],
    }),
  },
});

const answer = await muse.ask.fact({ topic: "space" });

assert.equal(answer.status, "done");
assert.deepEqual(
  answer.attempts.map(({ status }) => status),
  ["refused", "said"],
);
assert(answer.cost.usd !== null && answer.cost.usd > 0.0001);
