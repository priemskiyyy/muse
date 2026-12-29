import { say } from "@priemskiyyy/muse";
import type { Question } from "@priemskiyyy/muse";
import { ADAPTERS } from "src/utils/ADAPTERS.fixture";
import { connect } from "src/utils/connect.fixture";
import { LIMITS } from "src/utils/LIMITS";
import { tanstack } from "src/utils/tanstack";
import { expect, test } from "vitest";

const LIMIT = 12_345;

const createQuestion = (): Question => ({
  prompt: "fact",
  say: [say("One fact about space")],
  json: {
    type: "object",
    properties: { title: { type: "string" } },
    required: ["title"],
    additionalProperties: false,
  },
  maxTokens: LIMIT,
  signal: new AbortController().signal,
});

const names = Object.keys(ADAPTERS);

const ask = (name: string) => {
  const adapter = ADAPTERS[name]?.();

  if (adapter === undefined) {
    throw new Error(`There is no adapter "${name}"`);
  }

  return tanstack({ adapter, price: { in: 1, out: 4 } }).ask(createQuestion());
};

/** Where each provider reads it, as its own documentation says. */
const PLACES = {
  anthropic: { max_tokens: LIMIT },
  bedrock: { max_completion_tokens: LIMIT },
  "bedrock-responses": { max_output_tokens: LIMIT },
  byteplus: { max_tokens: LIMIT },
  cloudflare: { max_tokens: LIMIT },
  gemini: { generationConfig: { maxOutputTokens: LIMIT } },
  grok: { max_output_tokens: LIMIT },
  groq: { max_completion_tokens: LIMIT },
  mistral: { max_tokens: LIMIT },
  ollama: { options: { num_predict: LIMIT } },
  openai: { max_output_tokens: LIMIT },
  "openai-chat": { max_completion_tokens: LIMIT },
  openrouter: { max_completion_tokens: LIMIT },
  "openrouter-responses": { max_output_tokens: LIMIT },
};

test.each(Object.entries(PLACES))(
  "%s hears how much its model may write",
  async (name, place) => {
    const requests = connect(() => new Response("{}", { status: 400 }));

    await ask(name);

    expect(requests).toHaveLength(1);
    // Read from the request itself, because an adapter leaves out an option that it does not know, and says nothing.
    expect(JSON.parse(requests[0]?.body ?? "")).toMatchObject(place);
  },
);

test("every adapter that Muse knows was looked at", () => {
  expect(Object.keys(PLACES)).toEqual(names);
  // The one for the Converse API needs the SDK of Amazon, and that has no `fetch`.
  expect(new Set(Object.keys(LIMITS))).toEqual(
    new Set([...names, "bedrock-converse"]),
  );
});

test.each(names)("%s asks once when it is too busy", async (name) => {
  const requests = connect(
    () =>
      new Response(
        JSON.stringify({ error: { message: "Slow down", code: 429 } }),
        {
          status: 429,
          headers: { "retry-after": "7", "content-type": "application/json" },
        },
      ),
  );

  const said = await ask(name);

  expect(requests).toHaveLength(1);
  expect(said).toMatchObject({
    status: "unavailable",
    because: "too busy",
    cost: { usd: 0 },
  });

  // The adapter for Gemini goes around `wrapFetch`, and has the status only.
  if (name !== "gemini") {
    expect(said).toMatchObject({ again: { in: "7s" }, code: "429" });
  }
});

test.each(names)("%s asks once when it breaks", async (name) => {
  const requests = connect(() => new Response("{}", { status: 500 }));

  const said = await ask(name);

  expect(requests).toHaveLength(1);
  expect(said).toMatchObject({
    status: "unavailable",
    because: "broken",
    cost: { usd: null },
  });
});

test.each(names)("%s asks once when nobody is there", async (name) => {
  const requests = connect(() => {
    throw new TypeError("fetch failed");
  });

  const said = await ask(name);

  expect(requests).toHaveLength(1);
  expect(said).toMatchObject({ status: "unavailable", cost: { usd: null } });
});
