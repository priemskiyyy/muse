// Muse in an app of Effect, with a model that is configured in Effect AI.
import assert from "node:assert/strict";
import { Muse, prompt, untrusted } from "@priemskiyyy/muse";
import { effect, model } from "@priemskiyyy/muse-effect";
import { Context, Effect, Stream } from "effect";
import { LanguageModel } from "effect/ai";
import { z } from "zod";

const service = LanguageModel.make({
  generateText: () =>
    Effect.succeed([
      { type: "text", text: '{"title":"Moon"}' },
      {
        type: "finish",
        reason: "stop",
        usage: { inputTokens: { total: 10 }, outputTokens: { total: 5 } },
      },
    ]),
  streamText: () => Stream.empty,
});

// Without a type of its own, so that a declaration has to name what it is.
export const program = Effect.gen(function* () {
  const writer = model(yield* service, {
    price: { in: 1, out: 4 },
    limit: () => Context.empty(),
  });

  const muse = new Muse({
    models: { writer },
    prompts: {
      fact: prompt({
        input: z.object({ topic: z.string() }),
        output: z.object({ title: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        write: ({ topic }) => [untrusted(topic)],
      }),
    },
  });

  const { ask, stream } = effect(muse);

  const { title } = yield* ask.fact({ topic: "space" });
  const states = yield* Stream.runCollect(stream.fact({ topic: "space" }));

  const failure = yield* effect(muse.budget({ usd: 0 }))
    .ask.fact({ topic: "space" })
    .pipe(Effect.flip);

  return { title, last: states.at(-1)?.status, tag: failure._tag };
});

assert.deepEqual(await Effect.runPromise(program), {
  title: "Moon",
  last: "done",
  tag: "too expensive",
});
