import { Effect, Stream } from "effect";
import type { Response } from "effect/ai";
import { LanguageModel } from "effect/ai";
import { record } from "src/utils/internal/record";
import { expect, test } from "vitest";

test("a stream that runs beside it is left alone", async () => {
  const parts: Response.PartEncoded[] = [];

  const { streamText } = Effect.runSync(
    LanguageModel.make({
      generateText: () => Effect.succeed([]),
      streamText: () => Stream.make({ type: "text-start", id: "1" }),
    }),
  );

  const heard = await Effect.runPromise(
    streamText({ prompt: "Hi" }).pipe(Stream.runCollect, record(parts)),
  );

  expect(heard).toHaveLength(1);
  expect(parts).toEqual([]);
});
