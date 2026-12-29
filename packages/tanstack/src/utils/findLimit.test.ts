import { MuseError } from "@priemskiyyy/muse";
import type { AnyTextAdapter } from "@tanstack/ai";
import { createOpenaiChat } from "@tanstack/ai-openai";
import { openaiCompatibleText } from "@tanstack/ai-openai/compatible";
import { fakeText } from "@tanstack/ai/testing";
import { findLimit } from "src/utils/findLimit";
import { expect, test } from "vitest";

const price = { in: 1, out: 4 };

test("an adapter that nobody knows has to say how it hears the limit", () => {
  const adapter = fakeText();

  expect(() => findLimit({ adapter, price })).toThrow(MuseError);
  expect(() => findLimit({ adapter, price })).toThrow(
    '"fake" limits what a model writes',
  );
  expect(
    findLimit({ adapter, price, limit: (tokens) => ({ most: { tokens } }) })(9),
  ).toEqual({ most: { tokens: 9 } });
});

test("whoever says it is right, even for one that Muse knows", () => {
  const adapter = createOpenaiChat("gpt-5.2", "key");

  expect(findLimit({ adapter, price })(9)).toEqual({ max_output_tokens: 9 });
  expect(
    findLimit({ adapter, price, limit: (tokens) => ({ other: tokens }) })(9),
  ).toEqual({ other: 9 });
});

test("a provider that speaks like OpenAI says it itself", () => {
  const adapter: AnyTextAdapter = openaiCompatibleText("my-model", {
    name: "mine",
    baseURL: "https://provider.test",
    apiKey: "key",
  });

  expect(findLimit({ adapter, price })(9)).toEqual({ max_tokens: 9 });
});
