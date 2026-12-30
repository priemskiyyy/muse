import { APICallError } from "@ai-sdk/provider";
import { say } from "@priemskiyyy/muse";
import type { Question, Said, Toolbox } from "@priemskiyyy/muse";
import { testModel } from "@priemskiyyy/muse/testing";
import type { ModelScene } from "@priemskiyyy/muse/testing";
import { NoObjectGeneratedError, registerTelemetry } from "ai";
import type { FinishReason } from "ai";
import { ai } from "src/utils/ai";
import { createProvider } from "src/utils/createProvider.fixture";
import type { Act } from "src/utils/createProvider.fixture";
import { expect, test, vi } from "vitest";

const PRICE = { in: 1, out: 4 };
const TOKENS = { in: 100, out: 50 };
const COST = { usd: 0.0003, tokens: TOKENS };
const UNKNOWN = { usd: null, tokens: null };
const FREE = { usd: 0, tokens: { in: 0, out: 0 } };

const GOOD = JSON.stringify({ title: "Moon", text: "It drifts away." });

const refuse = (statusCode?: number, responseHeaders = {}) =>
  new APICallError({
    message: "One fact about space",
    url: "https://provider.test",
    requestBodyValues: {},
    responseHeaders,
    ...(statusCode === undefined ? {} : { statusCode }),
  });

const play = ({ call, does, tokens, value }: ModelScene): Act => {
  const text = JSON.stringify(value);

  const acts: { [Does in ModelScene["does"]]: Act } = {
    said: { text, finish: "stop", tokens },
    called: {
      text,
      calls: [{ name: call.name, input: JSON.stringify(call.input) }],
      finish: "tool-calls",
      tokens,
    },
    garbled: { text: "Sure! Here it is.", finish: "stop", tokens },
    refused: { text: "", finish: "content-filter", tokens },
    "cut off": { text: text.slice(0, 12), finish: "length", tokens },
    "too busy": { throws: refuse(429) },
    offline: { throws: refuse() },
    broken: { throws: refuse(500) },
    silent: "silent",
  };

  return acts[does];
};

testModel({
  name: "the AI SDK",
  test,
  create: (scene, { price }) => {
    const { model, requests } = createProvider(play(scene));

    return {
      model: ai({ model, price }),
      asked: () => requests,
      isStopped: () =>
        requests.every(({ abortSignal }) => abortSignal?.aborted === true),
    };
  },
});

const createQuestion = (more: Partial<Question> = {}): Question => ({
  prompt: "fact",
  say: [say("One fact about space")],
  json: { type: "object", properties: { title: { type: "string" } } },
  maxTokens: 100,
  signal: new AbortController().signal,
  ...more,
});

const askTwice = async (act: Act) => {
  const ways = [{}, { partial: () => {} }];

  return Promise.all(
    ways.map(async (way): Promise<Said> => {
      const { model } = createProvider(act);

      return ai({ model, price: PRICE }).ask(createQuestion(way));
    }),
  );
};

const LOGS: ("log" | "info" | "warn" | "error")[] = [
  "log",
  "info",
  "warn",
  "error",
];

const WEATHER = {
  name: "weather",
  about: "The weather in a city",
  json: { type: "object", properties: { city: { type: "string" } } },
};

const TOOLS: Toolbox = { list: [WEATHER], rounds: [], look: "may" };

test("a model that has to look something up gets no schema, or some would answer at once", async () => {
  for (const way of [{}, { partial: () => {} }]) {
    const { model, requests } = createProvider({
      text: GOOD,
      calls: [{ name: "weather", input: '{"city":"Berlin"}' }],
      finish: "tool-calls",
      tokens: TOKENS,
    });

    const { ask } = ai({ model, price: PRICE });

    for (const look of ["must", "may"] satisfies Toolbox["look"][]) {
      expect(
        await ask(createQuestion({ ...way, tools: { ...TOOLS, look } })),
      ).toMatchObject({ status: "called", cost: COST });
    }

    expect(requests).toMatchObject([
      { toolChoice: { type: "required" }, tools: [{ name: "weather" }] },
      { toolChoice: { type: "auto" }, responseFormat: { type: "json" } },
    ]);
    expect(requests[0]?.responseFormat?.type).not.toBe("json");
  }
});

test("a model gets its thoughts back as they were, and the results that Muse has for it", async () => {
  for (const way of [{}, { partial: () => {} }]) {
    const { model, requests } = createProvider({
      text: GOOD,
      calls: [
        { name: "weather", input: '{"city":"Berlin"}' },
        // The AI SDK has an answer of its own for these two.
        { name: "weather", input: '{"city":' },
        { name: "wether", input: "{}" },
      ],
      finish: "tool-calls",
      tokens: TOKENS,
    });

    const { ask } = ai({ model, price: PRICE });
    const said = await ask(createQuestion({ ...way, tools: TOOLS }));

    expect(said).toMatchObject({
      status: "called",
      cost: COST,
      calls: [
        { id: "0", name: "weather", input: { city: "Berlin" } },
        { id: "1", name: "weather", input: '{"city":' },
        { id: "2", name: "wether", input: {} },
      ],
    });

    const results = ["Rain", "No JSON", "No tool"].map((text, index) => ({
      id: `${index}`,
      name: index === 2 ? "wether" : "weather",
      text,
    }));

    const turn = said.status === "called" ? said.turn : null;

    expect(
      await ask(
        createQuestion({
          ...way,
          tools: {
            list: [WEATHER],
            rounds: [{ turn, results }],
            look: "done",
          },
        }),
      ),
    ).toMatchObject({ status: "said", cost: COST });

    const [first, second] = requests;

    expect(first).toMatchObject({
      toolChoice: { type: "auto" },
      tools: [
        {
          name: "weather",
          description: "The weather in a city",
          inputSchema: WEATHER.json,
        },
      ],
    });
    expect(second).toMatchObject({
      // The tools stay, because some providers want to know what was called.
      toolChoice: { type: "none" },
      tools: [{ name: "weather" }],
    });

    const [, own, answer, ...others] = second?.prompt ?? [];

    expect(others).toEqual([]);
    expect(own).toMatchObject({
      role: "assistant",
      content: [
        {
          type: "reasoning",
          text: "Hm",
          providerOptions: { provider: { signature: "signed" } },
        },
        {
          type: "tool-call",
          toolCallId: "0",
          input: { city: "Berlin" },
          providerOptions: { provider: { signature: "signed" } },
        },
        { type: "tool-call", toolCallId: "1" },
        { type: "tool-call", toolCallId: "2" },
      ],
    });
    expect(answer).toMatchObject({
      role: "tool",
      content: results.map(({ id, name, text }) => ({
        type: "tool-result",
        toolCallId: id,
        toolName: name,
        output: { type: "text", value: text },
      })),
    });
  }
});

test.each<[string, FinishReason, typeof TOKENS | null, Partial<Said>]>([
  ["that says `stop`", "stop", TOKENS, { status: "called", cost: COST }],
  ["that says nothing of use", "other", TOKENS, { status: "called" }],
  // The call is whole, and only the bill is missing. Then it was the worst.
  ["that just ends", "other", null, { status: "called", cost: UNKNOWN }],
  ["that was cut off", "length", TOKENS, { status: "cut off" }],
  ["that was refused", "content-filter", TOKENS, { status: "refused" }],
])("a call of a provider %s", async (_, finish, tokens, expected) => {
  const calls = [{ name: "weather", input: "{}" }];

  for (const way of [{}, { partial: () => {} }]) {
    const { model } = createProvider({
      text: "",
      calls,
      finish,
      tokens,
    });

    const { ask } = ai({ model, price: PRICE });

    expect(await ask(createQuestion({ ...way, tools: TOOLS }))).toMatchObject(
      expected,
    );

    expect((await ask(createQuestion(way))).status).not.toBe("called");
  }
});

const HALF = '{"title":"Mo';

test.each<[string, Act, Partial<Said>]>([
  [
    "JSON between fences is no JSON",
    { text: `\`\`\`json\n${GOOD}\n\`\`\``, finish: "stop", tokens: TOKENS },
    { status: "garbled", cost: COST },
  ],
  [
    "no text at all is no answer",
    { text: "", finish: "stop", tokens: TOKENS },
    { status: "garbled", cost: COST },
  ],
  [
    "a filter that comes late still refuses",
    { text: GOOD, finish: "content-filter", tokens: TOKENS },
    { status: "refused", cost: COST },
  ],
  [
    "a filter in the middle refuses",
    { text: HALF, finish: "content-filter", tokens: TOKENS },
    { status: "refused", cost: COST },
  ],
  [
    "whatever reached the limit was cut off, even when it looks whole",
    { text: GOOD, finish: "length", tokens: TOKENS },
    { status: "cut off", cost: COST },
  ],
  [
    "a model that only thought was cut off",
    { text: "", finish: "length", tokens: TOKENS },
    { status: "cut off", cost: COST },
  ],
  [
    "another reason with a whole answer is an answer",
    { text: GOOD, finish: "other", tokens: TOKENS },
    { status: "said", cost: COST },
  ],
  [
    "another reason with half an answer is garbled",
    { text: HALF, finish: "other", tokens: TOKENS },
    { status: "garbled", cost: COST },
  ],
  [
    "a stream that nobody closed is a line that broke",
    { text: HALF, finish: "interrupted", tokens: TOKENS },
    {
      status: "unavailable",
      because: "offline",
      code: "interrupted",
      cost: UNKNOWN,
    },
  ],
  [
    "a provider that failed is broken, and it may not have counted everything",
    { text: HALF, finish: "error", tokens: TOKENS },
    { status: "unavailable", because: "broken", code: "error", cost: UNKNOWN },
  ],
  [
    "an answer that never fitted the schema was counted and paid, and another try may help",
    {
      text: "",
      finish: "error",
      raw: "schema_enforcement_failed",
      tokens: TOKENS,
    },
    { status: "garbled", cost: COST },
  ],
  [
    "nobody knows the cost of an answer without usage",
    { text: GOOD, finish: "stop", tokens: null },
    { status: "said", cost: UNKNOWN },
  ],
  [
    "a provider with too much to do says when",
    { throws: refuse(429, { "retry-after": "7" }) },
    {
      status: "unavailable",
      because: "too busy",
      again: { in: "7s" },
      code: "429",
      cost: FREE,
    },
  ],
  [
    "whoever is refused at once pays nothing",
    { throws: refuse(401) },
    { status: "unavailable", because: "broken", code: "401", cost: FREE },
  ],
  [
    "a line that never stood is offline",
    { throws: new TypeError("fetch failed") },
    {
      status: "unavailable",
      because: "offline",
      code: "TypeError",
      cost: UNKNOWN,
    },
  ],
  [
    "an error that nobody knows is a broken one",
    { throws: new RangeError("One fact about space") },
    {
      status: "unavailable",
      because: "broken",
      code: "RangeError",
      cost: UNKNOWN,
    },
  ],
  [
    "even when it is no error",
    { throws: "One fact about space" },
    {
      status: "unavailable",
      because: "broken",
      code: "unknown",
      cost: UNKNOWN,
    },
  ],
])("%s", async (_, act, expected) => {
  const [asked, watched] = await askTwice(act);

  expect(asked).toMatchObject(expected);
  expect(watched).toEqual(asked);
});

test("a middleware that finds no object there does not have to say why", async () => {
  const throws = Object.assign(
    new NoObjectGeneratedError({
      response: { id: "1", timestamp: new Date(0), modelId: "test" },
      usage: {
        inputTokens: undefined,
        inputTokenDetails: {
          noCacheTokens: undefined,
          cacheReadTokens: undefined,
          cacheWriteTokens: undefined,
        },
        outputTokens: undefined,
        outputTokenDetails: {
          textTokens: undefined,
          reasoningTokens: undefined,
        },
        totalTokens: undefined,
      },
      finishReason: "stop",
    }),
    { finishReason: undefined },
  );

  const { model } = createProvider({ throws });
  const said = await ai({ model, price: PRICE }).ask(createQuestion());

  expect(said).toMatchObject({ because: "offline", code: "other" });
});

test("a stop ends a stream that nobody hears from", async () => {
  const { model } = createProvider("silent");
  const stop = new AbortController();

  const said = ai({ model, price: PRICE }).ask(
    createQuestion({ partial: () => {}, signal: stop.signal }),
  );

  stop.abort();

  expect(await said).toMatchObject({ status: "unavailable", cost: UNKNOWN });
});

test("nobody knows what a stream cost that broke in the middle", async () => {
  const overloaded = { type: "overloaded_error", statusCode: 529 };

  for (const breaks of [overloaded, refuse(529)]) {
    const [, watched] = await askTwice({ text: HALF, breaks });

    expect(watched).toMatchObject({
      status: "unavailable",
      because: "too busy",
      cost: UNKNOWN,
    });
  }

  const [, unnamed] = await askTwice({
    text: HALF,
    breaks: { type: "api_error" },
  });

  expect(unnamed).toMatchObject({ because: "broken", code: "api_error" });
});

test("a stream that just ends is a line that broke, unless all of it is there", async () => {
  const [, half] = await askTwice({ text: HALF, ends: true });
  const [, whole] = await askTwice({ text: GOOD, ends: true });

  expect(half).toMatchObject({ because: "offline", cost: UNKNOWN });
  expect(whole).toMatchObject({ status: "said", cost: UNKNOWN });
});

test("tokens that the provider kept have a price of their own", async () => {
  const { model } = createProvider({
    text: GOOD,
    finish: "stop",
    tokens: { in: 100, out: 50, read: 60, write: 20 },
  });

  const price = { ...PRICE, cache: { read: 0.1, write: 1.25 } };
  const { cost } = await ai({ model, price }).ask(createQuestion());

  expect(cost).toEqual({
    usd: 0.000251,
    tokens: { in: 100, out: 50, cache: { read: 60, write: 20 } },
  });
});

test("the provider gets the limit, the schema and the pictures", async () => {
  const { model, requests } = createProvider({
    text: GOOD,
    finish: "stop",
    tokens: TOKENS,
  });

  const question = createQuestion({
    say: [
      say("What is this?"),
      { type: "image", url: "https://example.com/moon.png" },
      { type: "image", url: "data:image/png;base64,iVBORw0KGgo=" },
    ],
  });

  await ai({ model, price: null }).ask(question);

  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({
    maxOutputTokens: 100,
    responseFormat: { type: "json", schema: question.json },
    prompt: [
      {
        role: "user",
        content: [
          { type: "text", text: "What is this?" },
          {
            type: "file",
            data: { type: "url", url: new URL("https://example.com/moon.png") },
          },
          {
            type: "file",
            mediaType: "image/png",
            data: { type: "data", data: "iVBORw0KGgo=" },
          },
        ],
      },
    ],
  });
});

test("no question gets into the log or into the telemetry of somebody else", async () => {
  const seen: unknown[] = [];
  const written = vi.fn();

  for (const way of LOGS) {
    vi.spyOn(console, way).mockImplementation(written);
  }

  const see = (event: unknown) => {
    seen.push(event);
  };

  registerTelemetry({
    onStart: see,
    onLanguageModelCallStart: see,
    onLanguageModelCallEnd: see,
    onStepEnd: see,
    onEnd: see,
  });

  await askTwice({ throws: refuse(500) });
  await askTwice({ text: GOOD, finish: "stop", tokens: TOKENS });

  expect(written).not.toHaveBeenCalled();
  expect(JSON.stringify(seen)).not.toContain("One fact about space");
  expect(JSON.stringify(seen)).not.toContain("Moon");
  expect(JSON.stringify(seen)).toContain('"fact"');
});
