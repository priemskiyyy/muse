import { Muse, prompt, say } from "@priemskiyyy/muse";
import type { DescribedSchema, Question } from "@priemskiyyy/muse";
import { testModel } from "@priemskiyyy/muse/testing";
import type { ModelScene } from "@priemskiyyy/muse/testing";
import { Context, Effect, Stream, Tracer } from "effect";
import { AiError, LanguageModel } from "effect/ai";
import { connect } from "src/utils/connect.fixture";
import { model } from "src/utils/model";
import { PROVIDERS } from "src/utils/PROVIDERS.fixture";
import { expect, test } from "vitest";
import { z } from "zod";

const refuse = (status: number, headers: { [name: string]: string } = {}) => {
  // OpenRouter's package takes an error for one only when it looks like this.
  const error = { code: status, message: "About space", type: "api_error" };

  return () => Response.json({ type: "error", error }, { status, headers });
};

const waitForStop = ({ signal }: { signal: AbortSignal | undefined }) =>
  new Promise<Response>((_, reject) => {
    signal?.addEventListener("abort", () => {
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const NAMES: (keyof typeof PROVIDERS)[] = [
  "anthropic",
  "openai",
  "openai-compat",
  "openrouter",
];

for (const name of NAMES) {
  const { write } = PROVIDERS[name];

  testModel({
    name,
    test,
    create: ({ does, tokens, value }: ModelScene, { price }) => {
      const text = JSON.stringify(value);

      const ways: {
        [Does in ModelScene["does"]]: Parameters<typeof connect>[1];
      } = {
        said: () => write({ text, finish: "stop", tokens }),
        called: () => {
          throw new TypeError("It has no tools.");
        },
        garbled: () => write({ text: "Sure! Here", finish: "stop", tokens }),
        refused: () => write({ text: "", finish: "refused", tokens }),
        "cut off": () =>
          write({ text: text.slice(0, 12), finish: "length", tokens }),
        "too busy": refuse(429),
        offline: () => {
          throw new TypeError("fetch failed");
        },
        broken: refuse(500),
        silent: waitForStop,
      };

      const { model, requests } = connect(name, ways[does], { price });

      return {
        model,
        asked: () => requests,
        isStopped: () =>
          requests.every(({ signal }) => signal?.aborted === true),
      };
    },
  });
}

const TOKENS = { in: 100, out: 50 };
const COST = { usd: 0.0003, tokens: TOKENS };
const UNKNOWN = { usd: null, tokens: null };

const createQuestion = (more: Partial<Question> = {}): Question => ({
  prompt: "fact",
  say: [say("One fact about space")],
  json: {
    type: "object",
    properties: {
      title: { type: "string", maxLength: 10, pattern: "^[A-Z]" },
      text: { type: "string" },
    },
    required: ["title"],
    additionalProperties: false,
  },
  maxTokens: 77,
  signal: new AbortController().signal,
  ...more,
});

type Tree = { name: string; children: Tree[] };

const tree: z.ZodType<Tree, Tree> = z.lazy(() =>
  z.object({ name: z.string(), children: z.array(tree) }),
);

/** One question to this provider, for an answer that Zod describes. */
const askFor = async (
  name: keyof typeof PROVIDERS,
  value: object,
  output: DescribedSchema,
) => {
  const { write } = PROVIDERS[name];

  const { model: writer, requests } = connect(name, () =>
    write({ text: JSON.stringify(value), finish: "stop", tokens: TOKENS }),
  );

  const { ask } = new Muse({
    models: { writer },
    prompts: {
      fact: prompt({
        input: z.string(),
        output,
        models: ["writer"],
        maxTokens: 100,
        write: (topic) => topic,
      }),
    },
  });

  return { answer: await ask.fact("space"), requests };
};

test.each(NAMES)("%s takes an object in an object", async (name) => {
  const value = { title: "Moon", scene: { mood: "calm" } };

  const { answer } = await askFor(
    name,
    value,
    z.object({
      title: z.string(),
      scene: z.object({ mood: z.enum(["calm", "wild"]) }),
    }),
  );

  expect(answer).toMatchObject({ status: "done", data: value });
});

test.each(NAMES)("%s takes a tree, or nobody is asked", async (name) => {
  const value = {
    root: { name: "a", children: [{ name: "b", children: [] }] },
  };

  const { answer, requests } = await askFor(
    name,
    value,
    z.object({ root: tree }),
  );

  if (name === "anthropic") {
    expect(answer).toMatchObject({ status: "unavailable", because: "broken" });
    expect(requests).toEqual([]);
  } else {
    expect(answer).toMatchObject({ status: "done", data: value });
  }
});

test.each(NAMES)(
  "%s: a field that is missing is missing, and `null` stays where it may be",
  async (name) => {
    const way = z.discriminatedUnion("by", [
      z.object({ by: z.literal("foot"), minutes: z.int().optional() }),
      z.object({ by: z.literal("train"), line: z.string().nullable() }),
    ]);

    const { answer } = await askFor(
      name,
      {
        last: null,
        note: null,
        ways: [
          { by: "foot", minutes: null },
          { by: "train", line: null },
        ],
      },
      z.object({
        last: z.string().nullable(),
        note: z.string().optional(),
        ways: z.array(way),
      }),
    );

    expect(answer).toMatchObject({ status: "done" });
    expect(answer).toHaveProperty("data", {
      last: null,
      ways: [{ by: "foot" }, { by: "train", line: null }],
    });
  },
);

const readBody = ({ body }: { body: string } = { body: "" }): unknown =>
  JSON.parse(body);

test.each(NAMES)("%s: the limit is in the request", async (name) => {
  const { model, requests } = connect(name, refuse(400));

  await model.ask(createQuestion());

  expect(readBody(requests[0])).toHaveProperty(PROVIDERS[name].field, 77);
});

test("a field that may be missing is missing, and never `null`", async () => {
  const { write } = PROVIDERS.openai;

  const { model } = connect("openai", () =>
    write({
      text: '{"title":"Moon","text":null}',
      finish: "stop",
      tokens: TOKENS,
    }),
  );

  expect(await model.ask(createQuestion())).toEqual({
    status: "said",
    value: { title: "Moon" },
    cost: COST,
  });
});

test("an answer that breaks a rule of the schema comes back as it is, and somebody has paid for it", async () => {
  const { write } = PROVIDERS.anthropic;
  const value = { title: "Much too long for this" };

  const { model } = connect("anthropic", () =>
    write({ text: JSON.stringify(value), finish: "stop", tokens: TOKENS }),
  );

  // Muse checks it, and then the model hears what was wrong.
  expect(await model.ask(createQuestion())).toEqual({
    status: "said",
    value,
    cost: COST,
  });
});

test("what was read from a cache has a price of its own", async () => {
  const { model } = connect("openai", async () => {
    const response = PROVIDERS.openai.write({
      text: '{"title":"Moon"}',
      finish: "stop",
      tokens: TOKENS,
    });

    const body = await response.text();

    return new Response(
      body.replace('"cached_tokens":0', '"cached_tokens":40'),
      { headers: { "content-type": "application/json" } },
    );
  });

  expect(await model.ask(createQuestion())).toMatchObject({
    cost: { tokens: { in: 100, out: 50, cache: { read: 40, write: 0 } } },
  });
});

test("whoever is told when to come again says so", async () => {
  const { model } = connect("anthropic", refuse(429, { "retry-after": "7" }));

  expect(await model.ask(createQuestion())).toMatchObject({
    because: "too busy",
    again: { in: "7s" },
    code: "RateLimitError",
    cost: { usd: 0 },
  });
});

test("no word of a question or of an error gets out", async () => {
  const { model } = connect("openai", refuse(400));

  expect(JSON.stringify(await model.ask(createQuestion()))).not.toContain(
    "space",
  );
});

test("a picture is an address or the data", async () => {
  const { model, requests } = connect("anthropic", refuse(400));

  await model.ask(
    createQuestion({
      say: [
        say("What is this?"),
        { type: "image", url: "https://example.com/moon.png" },
        { type: "image", url: "data:image/png;base64,iVBORw0KGgo=" },
      ],
    }),
  );

  expect(readBody(requests[0])).toMatchObject({
    messages: [
      {
        content: [
          { type: "text", text: "What is this?" },
          { source: { type: "url", url: "https://example.com/moon.png" } },
          { source: { media_type: "image/png", data: "iVBORw0KGgo=" } },
        ],
      },
    ],
  });
});

type Generate = Parameters<typeof LanguageModel.make>[0]["generateText"];

/** A model that the test writes, without a line. */
const createOwn = (
  generateText: Generate,
  { context }: { context?: Context.Context<never> } = {},
) =>
  model(
    Effect.runSync(
      LanguageModel.make({ generateText, streamText: () => Stream.empty }),
    ),
    {
      price: { in: 1, out: 4 },
      limit: () => Context.empty(),
      ...(context === undefined ? {} : { context }),
    },
  );

test("a provider that does not count is one whose cost nobody knows", async () => {
  const text = '{"title":"Moon"}';

  const silent = createOwn(() => Effect.succeed([{ type: "text", text }]));

  expect(await silent.ask(createQuestion())).toMatchObject({ cost: UNKNOWN });

  const vague = createOwn(() =>
    Effect.succeed([
      { type: "text", text },
      {
        type: "finish",
        reason: "unknown",
        usage: { inputTokens: {}, outputTokens: {} },
      },
    ]),
  );

  expect(await vague.ask(createQuestion())).toMatchObject({
    status: "said",
    cost: UNKNOWN,
  });
});

test("a provider that breaks in the middle is not free", async () => {
  const { ask } = createOwn(() =>
    Effect.succeed([
      {
        type: "finish",
        reason: "error",
        usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
      },
    ]),
  );

  expect(await ask(createQuestion())).toMatchObject({
    status: "unavailable",
    because: "broken",
    cost: UNKNOWN,
  });
});

const fail = (reason: AiError.AiErrorReason) =>
  createOwn(() =>
    Effect.fail(AiError.make({ module: "test", method: "test", reason })),
  );

test("a provider that does not take the question refuses it, and takes nothing for that", async () => {
  const { ask } = fail(
    new AiError.ContentPolicyError({ description: "About space" }),
  );

  expect(await ask(createQuestion())).toEqual({
    status: "refused",
    cost: { usd: 0, tokens: { in: 0, out: 0 } },
  });
});

test("an answer that nobody could read was not free", async () => {
  const { ask } = fail(
    new AiError.InvalidResponseError({
      description: "About space",
      http: { response: { status: 200, headers: {} } },
    }),
  );

  expect(await ask(createQuestion())).toMatchObject({
    status: "unavailable",
    code: "InvalidResponseError",
    cost: UNKNOWN,
  });
});

test("a client with a mistake in it is broken", async () => {
  const { ask } = createOwn(() => Effect.die(new Error("About space")));

  expect(await ask(createQuestion())).toMatchObject({
    status: "unavailable",
    code: "defect",
    cost: UNKNOWN,
  });
});

test("the tracer and the policies of the app are asked, too", async () => {
  const seen: string[] = [];

  const tracer = Tracer.make({
    span: (options) => {
      seen.push(options.name);

      return new Tracer.NativeSpan(options);
    },
  });

  const context = Context.empty().pipe(
    Context.add(Tracer.Tracer, tracer),
    Context.add(LanguageModel.CurrentProviderTransformer, {
      generateText: (generate) => {
        seen.push("policy");

        return generate;
      },
      streamText: (stream) => stream,
    }),
  );

  const { ask } = createOwn(
    () => Effect.succeed([{ type: "text", text: '{"title":"Moon"}' }]),
    { context },
  );

  await ask(createQuestion());

  expect(seen).toEqual(["LanguageModel.generateObject", "policy"]);
});
