import { Muse, prompt, say } from "@priemskiyyy/muse";
import type { Question, Toolbox } from "@priemskiyyy/muse";
import { testModel } from "@priemskiyyy/muse/testing";
import type { ModelScene } from "@priemskiyyy/muse/testing";
import { ollamaText } from "@tanstack/ai-ollama";
import { createOpenRouterText } from "@tanstack/ai-openrouter";
import { ADAPTERS } from "src/utils/ADAPTERS.fixture";
import { connect } from "src/utils/connect.fixture";
import { CALLS, PROTOCOLS, SHY } from "src/utils/PROTOCOLS.fixture";
import { tanstack } from "src/utils/tanstack";
import { tidy } from "src/utils/tidy.fixture";
import { expect, test, vi } from "vitest";
import { z } from "zod";

const refuse = (status: number) => () => new Response("{}", { status });

const waitForStop = ({ signal }: { signal: AbortSignal | undefined }) =>
  new Promise<Response>((_, reject) => {
    signal?.addEventListener("abort", () => {
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const NAMES: (keyof typeof PROTOCOLS)[] = [
  "anthropic",
  "gemini",
  "grok",
  "openai",
  "openai-chat",
  "openrouter",
];

for (const name of NAMES) {
  const write = PROTOCOLS[name];

  testModel({
    name,
    test,
    create: ({ call, does, tokens, value }: ModelScene, { price }) => {
      const text = JSON.stringify(value);

      const ways: {
        [Does in ModelScene["does"]]: Parameters<typeof connect>[0];
      } = {
        said: () => write({ text, finish: "stop", tokens }),
        called: ({ body }) => {
          if (body.includes("It rains.")) {
            return write({ text, finish: "stop", tokens });
          }

          return CALLS[name](call, tokens);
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

      const requests = connect(ways[does]);
      const adapter = ADAPTERS[name]?.();

      if (adapter === undefined) {
        throw new Error(`There is no adapter "${name}"`);
      }

      return {
        model: tanstack({ adapter, price }),
        asked: () => requests,
        // Node does that by itself at any moment, and a stop must arrive all the same.
        isStopped: () => {
          tidy();

          return requests.every(({ signal }) => signal?.aborted === true);
        },
      };
    },
  });
}

// The adapter for Gemini goes around `wrapFetch`, and gives the signal to `fetch` itself.
const WRAPPED = NAMES.filter((name) => name !== "gemini");

test("openrouter: a stop gets lost in an adapter without an `HTTPClient`", async () => {
  const stop = new AbortController();
  const requests = connect(waitForStop);
  const adapter = createOpenRouterText("openai/gpt-5.2", "key");

  const end = tanstack({ adapter, price: PRICE }).ask(
    createQuestion({ signal: stop.signal }),
  );

  await expect.poll(() => requests).toHaveLength(1);
  tidy();
  stop.abort();

  expect(await end).toMatchObject({ status: "unavailable" });

  // When this one says `true`, TanStack/ai#2694 has arrived. Then `follow` in `openLine.ts`, the `HTTPClient` in the fixture and the note in the documentation can go.
  expect(requests[0]?.signal?.aborted).toBe(false);
});

// An adapter can lose the stop on the way to `fetch`, as the one for OpenRouter does.
test.each(WRAPPED)(
  "%s: a stop ends an answer that has begun, also when `fetch` does not hear of it",
  async (name) => {
    const cancel = vi.fn();
    const stop = new AbortController();

    const requests = connect(
      () =>
        new Response(new ReadableStream({ cancel }), {
          headers: { "content-type": "text/event-stream" },
        }),
    );

    const end = ask(name, { signal: stop.signal });

    await expect.poll(() => requests).toHaveLength(1);
    stop.abort();

    expect(await end).toMatchObject({ status: "unavailable" });
    await expect.poll(() => cancel).toHaveBeenCalledTimes(1);
  },
);

test.each(WRAPPED)(
  "%s: a stop waits for nobody, and an answer that comes later ends at once",
  async (name) => {
    const cancel = vi.fn();
    const stop = new AbortController();

    let answer = (_: Response) => {};

    const requests = connect(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    const end = ask(name, { signal: stop.signal });

    await expect.poll(() => requests).toHaveLength(1);
    stop.abort();

    expect(await end).toMatchObject({ status: "unavailable" });

    answer(new Response(new ReadableStream({ cancel })));
    await expect.poll(() => cancel).toHaveBeenCalledTimes(1);
  },
);

const LOGS: ("debug" | "error" | "info" | "log" | "warn")[] = [
  "debug",
  "error",
  "info",
  "log",
  "warn",
];

const PRICE = { in: 1, out: 4 };
const TOKENS = { in: 100, out: 50 };
const COST = { usd: 0.0003, tokens: TOKENS };
const UNKNOWN = { usd: null, tokens: null };

const GOOD = '{"title":"Moon","text":null}';
const HALF = '{"title":"Mo';

const createQuestion = (more: Partial<Question> = {}): Question => ({
  prompt: "fact",
  say: [say("One fact about space")],
  json: {
    type: "object",
    properties: { title: { type: "string" }, text: { type: "string" } },
    required: ["title"],
    additionalProperties: false,
  },
  maxTokens: 100,
  signal: new AbortController().signal,
  ...more,
});

const ask = (name: string, more: Partial<Question> = {}) => {
  const adapter = ADAPTERS[name]?.();

  if (adapter === undefined) {
    throw new Error(`There is no adapter "${name}"`);
  }

  return tanstack({ adapter, price: PRICE }).ask(createQuestion(more));
};

test.each(Object.entries(SHY))(
  "%s keeps to itself that a model refused, and it is garbled then",
  async (name, write) => {
    connect(() => write({ text: GOOD, finish: "stop", tokens: TOKENS }));
    expect(await ask(name)).toMatchObject({ status: "said", cost: COST });

    connect(() => write({ text: HALF, finish: "length", tokens: TOKENS }));
    expect(await ask(name)).toEqual({ status: "cut off", cost: COST });

    // When this one says "refused", TanStack AI has learned it, and the note in the documentation can go.
    connect(() => write({ text: "", finish: "refused", tokens: TOKENS }));
    expect(await ask(name)).toEqual({ status: "garbled", cost: COST });
  },
);

const way = z.discriminatedUnion("by", [
  z.object({ by: z.literal("foot"), minutes: z.int().optional() }),
  z.object({ by: z.literal("train"), line: z.string().nullable() }),
]);

test.each(Object.entries(PROTOCOLS))(
  "%s: a field that is missing is missing, and `null` stays where it may be",
  async (name, write) => {
    const adapter = ADAPTERS[name]?.();

    if (adapter === undefined) {
      throw new Error(`There is no adapter "${name}"`);
    }

    const muse = new Muse({
      models: { writer: tanstack({ adapter, price: PRICE }) },
      prompts: {
        trip: prompt({
          input: z.string(),
          output: z.object({
            last: z.string().nullable(),
            note: z.string().optional(),
            ways: z.array(way),
          }),
          models: ["writer"],
          maxTokens: 100,
          write: (topic) => topic,
        }),
      },
    });

    const text = JSON.stringify({
      last: null,
      note: null,
      ways: [
        { by: "foot", minutes: null },
        { by: "train", line: null },
      ],
    });

    connect(() => write({ text, finish: "stop", tokens: TOKENS }));

    const run = muse.stream.trip("the Moon");
    const seen: unknown[] = [];

    run.subscribe(() => {
      const state = run.get();

      if (state.status === "writing") {
        seen.push(state.partial);
      }
    });

    const data = {
      last: null,
      ways: [{ by: "foot" }, { by: "train", line: null }],
    };

    expect(await run.answer).toMatchObject({ status: "done" });
    expect(await run.answer).toHaveProperty("data", data);
    expect(seen.at(-1)).toEqual(data);
  },
);

test.each([
  "anthropic",
  "gemini",
  "openai-chat",
  "openai",
] satisfies (keyof typeof PROTOCOLS)[])(
  "%s: nobody knows what a stream cost that just ended",
  async (name) => {
    connect(() =>
      PROTOCOLS[name]({ text: HALF, finish: null, tokens: TOKENS }),
    );

    expect(await ask(name)).toMatchObject({
      status: "unavailable",
      because: "offline",
      cost: UNKNOWN,
    });
  },
);

test("whatever `fetch` throws, the line is broken", async () => {
  connect(() => {
    throw "One fact about space";
  });

  expect(await ask("openai")).toEqual({
    status: "unavailable",
    because: "offline",
    again: { in: "30s" },
    cost: UNKNOWN,
  });
});

test("the options of the adapter stay beside the limit", async () => {
  const requests = connect(() => new Response("{}", { status: 400 }));

  const adapter = ollamaText("llama3.3:latest", {
    defaultModelOptions: { options: { temperature: 0.2 } },
  });

  await tanstack({ adapter, price: PRICE }).ask(createQuestion());

  expect(JSON.parse(requests[0]?.body ?? "")).toMatchObject({
    options: { temperature: 0.2, num_predict: 100 },
  });
});

test("a picture comes as an address or in two pieces", async () => {
  const requests = connect(() => new Response("{}", { status: 400 }));

  await ask("anthropic", {
    say: [
      say("What is this?"),
      { type: "image", url: "https://example.com/moon.png" },
      { type: "image", url: "data:image/png;base64,iVBORw0KGgo=" },
    ],
  });

  expect(JSON.parse(requests[0]?.body ?? "")).toMatchObject({
    messages: [
      {
        content: [
          { type: "text", text: "What is this?" },
          {
            type: "image",
            source: { type: "url", url: "https://example.com/moon.png" },
          },
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/png",
              data: "iVBORw0KGgo=",
            },
          },
        ],
      },
    ],
  });
});

test("no question gets into the log", async () => {
  const written = vi.fn();

  for (const way of LOGS) {
    vi.spyOn(console, way).mockImplementation(written);
  }

  connect(() => new Response("{}", { status: 500 }));
  await ask("openai");

  connect(() =>
    PROTOCOLS.openai({ text: "Sure!", finish: "stop", tokens: TOKENS }),
  );
  await ask("openai");

  expect(written).not.toHaveBeenCalled();
});

test("nobody listens to the stop of a question that is over", async () => {
  connect(() => new Response("{}", { status: 500 }));

  const { signal } = new AbortController();
  const left = vi.spyOn(signal, "removeEventListener");

  await ask("openai", { signal });

  expect(left).toHaveBeenCalledWith("abort", expect.any(Function));
});

const WEATHER = {
  name: "weather",
  about: "The weather in a city",
  json: {
    type: "object",
    properties: { city: { type: "string" } },
    required: ["city"],
  },
};

const CALL = { name: "weather", input: { city: "Berlin" } };
const OPEN: Toolbox = { list: [WEATHER], rounds: [], look: "may" };

/** The same answer, with other words in it. */
const rewrite = async (answer: Response, before: string, after: string) => {
  const text = await answer.text();

  return new Response(text.replace(before, after), answer);
};

test.each(["anthropic", "gemini"] satisfies (keyof typeof CALLS)[])(
  "%s gets its signature back, or it would not take the call",
  async (name) => {
    const requests = connect(({ body }) => {
      if (body.includes("It rains.")) {
        return PROTOCOLS[name]({ text: GOOD, finish: "stop", tokens: TOKENS });
      }

      return CALLS[name](CALL, TOKENS);
    });

    const said = await ask(name, { tools: OPEN });

    const { calls, turn } =
      said.status === "called" ? said : { calls: [], turn: null };

    expect(calls).toMatchObject([CALL]);
    // A tape keeps it in a file.
    expect(JSON.parse(JSON.stringify(turn))).toEqual(turn);

    const results = calls.map(({ id, name }) => ({
      id,
      name,
      text: "It rains.",
    }));

    const rounds = [{ turn, results }];

    expect(
      await ask(name, { tools: { ...OPEN, rounds, look: "done" } }),
    ).toMatchObject({ status: "said", cost: COST });

    expect(requests.map(({ body }) => body.includes("c2lnbmVk"))).toEqual([
      false,
      true,
    ]);
  },
);

test.each(Object.entries({ ...PROTOCOLS, ...SHY }))(
  "%s: a model that calls nothing costs two requests at most, and one when it may not call",
  async (name, write) => {
    const requests = connect(({ body }) => {
      // The one for Mistral asks for a stream only when there are tools.
      const isStream = name === "mistral" && body.includes('"tools":');
      const answer = isStream ? PROTOCOLS["openai-chat"] : write;

      return answer({ text: GOOD, finish: "stop", tokens: TOKENS });
    });

    const said = await ask(name, { tools: OPEN });
    const count = requests.length;

    // Some adapters cannot offer tools and ask for an object at once. Muse has to hear of both requests.
    expect(count).toBeLessThanOrEqual(2);
    expect(said).toMatchObject({
      status: "said",
      value: { title: "Moon" },
      cost: { tokens: { in: 100 * count, out: 50 * count } },
    });

    expect(await ask(name, { tools: { ...OPEN, look: "done" } })).toMatchObject(
      { status: "said", cost: COST },
    );
    expect(requests).toHaveLength(count + 1);
  },
);

test.each([
  "anthropic",
  "openai-chat",
  "openrouter",
] satisfies (keyof typeof PROTOCOLS)[])(
  "%s: a model that has to look something up gets no schema, or some would answer at once",
  async (name) => {
    const requests = connect(() =>
      PROTOCOLS[name]({ text: "Hm", finish: "stop", tokens: TOKENS }),
    );

    // The core knows that this one was a guess.
    expect(await ask(name, { tools: { ...OPEN, look: "must" } })).toMatchObject(
      { status: "garbled", cost: COST },
    );

    await ask(name, { tools: OPEN });

    const [must, may] = requests.map(({ body }) => body);

    expect(must).toMatch(/"tool_choice":("required"|{"type":"any"})/);
    expect(must).not.toContain("title");
    expect(may).toContain("title");
  },
);

test("the first of two requests was paid, so a provider that is busy at the second was not free", async () => {
  let isFirst = true;

  const requests = connect(() => {
    if (isFirst) {
      isFirst = false;

      return PROTOCOLS["openai-chat"]({
        text: "Hm",
        finish: "stop",
        tokens: TOKENS,
      });
    }

    return new Response("{}", { status: 429 });
  });

  expect(await ask("mistral", { tools: OPEN })).toMatchObject({
    status: "unavailable",
    because: "too busy",
    cost: UNKNOWN,
  });
  expect(requests).toHaveLength(2);
});

test("a turn of somebody else is a mistake, and not a question without its answer", async () => {
  const requests = connect(() =>
    PROTOCOLS.openai({ text: GOOD, finish: "stop", tokens: TOKENS }),
  );

  for (const turn of [null, []]) {
    const rounds = [{ turn, results: [] }];

    await expect(ask("openai", { tools: { ...OPEN, rounds } })).rejects.toThrow(
      TypeError,
    );
  }

  expect(requests).toEqual([]);
});

test("a tool without fields may be called without a word", async () => {
  connect(() =>
    rewrite(
      CALLS["openai-chat"](CALL, TOKENS),
      '{\\"city\\":\\"Berlin\\"}',
      "",
    ),
  );

  expect(await ask("openai-chat", { tools: OPEN })).toMatchObject({
    status: "called",
    calls: [{ name: "weather", input: {} }],
  });
});

test("a tool that is not there is one request, too, because Muse tells the model", async () => {
  const requests = connect(() =>
    CALLS["openai-chat"]({ name: "wether", input: {} }, TOKENS),
  );

  expect(await ask("openai-chat", { tools: OPEN })).toMatchObject({
    status: "called",
    calls: [{ name: "wether", input: {} }],
    cost: COST,
  });
  expect(requests).toHaveLength(1);
});

test("an input that is no JSON stays a text, and Muse tells the model", async () => {
  const requests = connect(() =>
    rewrite(CALLS["openai-chat"](CALL, TOKENS), '\\"Berlin\\"}', '\\"Ber'),
  );

  expect(await ask("openai-chat", { tools: OPEN })).toMatchObject({
    status: "called",
    calls: [{ name: "weather", input: '{"city":"Ber' }],
  });
  expect(requests).toHaveLength(1);
});

test.each([
  [
    "text",
    "end_turn",
    () => PROTOCOLS.anthropic({ text: HALF, finish: "stop", tokens: TOKENS }),
  ],
  ["call", "tool_use", () => CALLS.anthropic(CALL, TOKENS)],
])(
  "a %s that never fitted the schema is paid, and no tool runs for it",
  async (_, reason, write) => {
    const requests = connect(() =>
      rewrite(write(), `"${reason}"`, '"schema_enforcement_failed"'),
    );

    expect(await ask("anthropic", { tools: OPEN })).toMatchObject({
      status: "garbled",
      cost: COST,
    });

    expect(requests).toHaveLength(1);
  },
);
