import { Muse, prompt, tool } from "@priemskiyyy/muse";
import { testModel } from "@priemskiyyy/muse/testing";
import type { ModelScene } from "@priemskiyyy/muse/testing";
import { ai } from "src/utils/ai";
import { PROVIDERS } from "src/utils/PROVIDERS.fixture";
import { expect, test } from "vitest";
import { z } from "zod";

type Request = { body: string; signal: AbortSignal | undefined };
type Answer = (request: Request) => Response | Promise<Response>;

const PRICE = { in: 1, out: 4 };
const TOKENS = { in: 100, out: 50 };
const COST = { usd: 0.0003, tokens: TOKENS };

const NAMES: (keyof typeof PROVIDERS)[] = ["anthropic", "openai"];

const isStream = ({ body }: Request) => body.includes('"stream":true');

const connect = (name: keyof typeof PROVIDERS, answer: Answer) => {
  const requests: Request[] = [];

  const model = PROVIDERS[name].create(async (_, init) => {
    const request = {
      body: await new Response(init?.body ?? "").text(),
      signal: init?.signal ?? undefined,
    };

    requests.push(request);

    return answer(request);
  });

  return { model, requests };
};

const refuse = (status: number) => () => new Response("{}", { status });

const waitForStop = ({ signal }: Request) =>
  new Promise<Response>((_, reject) => {
    signal?.addEventListener("abort", () => {
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

for (const name of NAMES) {
  const { write } = PROVIDERS[name];

  testModel({
    name: `the AI SDK for ${name}`,
    test,
    create: ({ call, does, tokens, value }, { price }) => {
      const text = JSON.stringify(value);

      const ways: { [Does in ModelScene["does"]]: Answer } = {
        said: (request) =>
          write({ text, finish: "stop", tokens }, isStream(request)),
        called: (request) => {
          const isBack = request.body.includes("It rains.");

          return write(
            { text, finish: "stop", tokens, ...(isBack ? {} : { call }) },
            isStream(request),
          );
        },
        garbled: (request) =>
          write(
            { text: "Sure! Here", finish: "stop", tokens },
            isStream(request),
          ),
        refused: (request) =>
          write({ text: "", finish: "refused", tokens }, isStream(request)),
        "cut off": (request) =>
          write(
            { text: text.slice(0, 12), finish: "length", tokens },
            isStream(request),
          ),
        "too busy": refuse(429),
        offline: () => {
          throw new TypeError("fetch failed");
        },
        broken: refuse(500),
        silent: waitForStop,
      };

      const { model, requests } = connect(name, ways[does]);

      return {
        model: ai({ model, price }),
        asked: () => requests,
        isStopped: () =>
          requests.every(({ signal }) => signal?.aborted === true),
      };
    },
  });
}

const createMuse = (name: keyof typeof PROVIDERS, answer: Answer) => {
  const { model, requests } = connect(name, answer);
  const ran: unknown[] = [];

  const muse = new Muse({
    models: { writer: ai({ model, price: PRICE }) },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.object({ title: z.string(), note: z.string().optional() }),
        models: ["writer"],
        maxTokens: 100,
        tools: {
          weather: tool({
            about: "The weather in a city",
            input: z.object({ city: z.string(), unit: z.string().optional() }),
            run: (input) => {
              ran.push(input);

              return "It rains.";
            },
          }),
        },
        write: (topic) => topic,
      }),
    },
  });

  return { muse, ran, requests };
};

test.each(NAMES)(
  "%s: what is missing is missing, in an answer and in what a tool gets",
  async (name) => {
    const { write } = PROVIDERS[name];

    const { muse, ran } = createMuse(name, (request) => {
      const text = JSON.stringify({ title: "Moon", note: null });

      const call = { name: "weather", input: { city: "Berlin", unit: null } };
      const isBack = request.body.includes("It rains.");

      return write(
        { text, finish: "stop", tokens: TOKENS, ...(isBack ? {} : { call }) },
        isStream(request),
      );
    });

    const asked = await muse.ask.fact("space");
    const streamed = await muse.stream.fact("space").answer;

    expect(asked).toMatchObject({ status: "done" });
    expect(asked).toHaveProperty("data", { title: "Moon" });
    expect(streamed).toMatchObject({ status: "done" });
    expect(streamed).toHaveProperty("data", { title: "Moon" });
    expect(ran).toEqual([{ city: "Berlin" }, { city: "Berlin" }]);
  },
);

test("what never fitted the schema of Claude is paid, and none of its calls runs", async () => {
  const { write } = PROVIDERS.anthropic;
  const call = { name: "weather", input: { city: "Berlin" } };

  const { muse, ran } = createMuse("anthropic", (request) =>
    write(
      { text: "", finish: "misfit", tokens: TOKENS, call },
      isStream(request),
    ),
  );

  const said = {
    status: "invalid",
    attempts: [{ status: "garbled", cost: COST }],
  };

  expect(await muse.ask.fact("space")).toMatchObject(said);
  expect(await muse.stream.fact("space").answer).toMatchObject(said);
  expect(ran).toEqual([]);
});

test("no provider sees a word that it refuses in a schema", async () => {
  const { requests: claude, muse: first } = createMuse(
    "anthropic",
    refuse(400),
  );

  const { requests: gpt, muse: second } = createMuse("openai", refuse(400));

  await first.ask.fact("space");
  await second.ask.fact("space");

  // The newest models of Anthropic refuse a tool that they have to call, and a thought that is switched off.
  expect(claude[0]?.body).toContain('"output_config":{"format"');
  expect(claude[0]?.body).not.toMatch(/"tool_choice":\{"type":"(?:any|tool)"/);
  expect(claude[0]?.body).not.toContain('"thinking"');
  expect(claude[0]?.body).not.toContain('"temperature"');
  expect(gpt[0]?.body).toContain('"required":["title","note"]');
  expect(gpt[0]?.body).toContain('"strict":true');
});
