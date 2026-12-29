import { Muse, prompt, tool } from "src/index";
import type { AnyTool, Said, Tool, ToolUse } from "src/index";
import { createMockModel } from "src/mock";
import { createTestMuse } from "src/testing";
import { z } from "zod";

const City = z.object({ city: z.string() });

export const weather = tool({
  about: "The weather in a city",
  input: City,
  run: async ({ city }, { signal }) => ({
    city: city.trim(),
    isLate: signal.aborted,
  }),
  most: { bytes: 400 },
});

const day = tool({
  about: "The name of a day",
  // What the model says is a text, and what the tool gets is a number.
  input: z.object({ day: z.string().transform((text) => text.length) }),
  run: ({ day: length }) => length.toFixed(),
});

const one = {
  input: z.object({ city: z.string() }),
  output: z.object({ wear: z.string() }),
  maxTokens: 100,
  write: ({ city }: { city: string }) => city,
};

const outfit = prompt({
  ...one,
  models: ["writer"],
  tools: { weather, day },
  calls: 2,
});

const plain = prompt({ ...one, models: ["writer"] });

const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: {
    outfit,
    plain,
    // In here TypeScript knows less of a prompt without tools.
    inline: prompt({ ...one, models: ["writer"] }),
    season: prompt({ ...one, models: ["writer"], tools: { day } }),
  },
});

export const anyOfThem: AnyTool[] = [weather, day];
export const oneOfThem: Tool<typeof City> = weather;

const { call } = createTestMuse(muse);

call.outfit.weather({ city: "Berlin" });
call.outfit.day({ day: "Monday" }, { after: "10ms" });
call.season.day({ day: "Monday" });

export const describe = (use: ToolUse) => {
  if (use.tool === null) {
    return use.status satisfies "unknown";
  }

  return use.tool.toUpperCase();
};

export const readAttempt = async () => {
  const { attempts } = await muse.ask.outfit({ city: "Berlin" });

  return attempts.flatMap(({ tools }) => tools ?? []).map(describe);
};

export const called: Said = {
  status: "called",
  calls: [{ id: "1", name: "weather", input: { city: "Berlin" } }],
  turn: null,
  cost: { usd: null, tokens: null },
};

// @ts-expect-error a tool gets what its schema gives
tool({ about: "x", input: City, run: ({ town }) => town });

// @ts-expect-error a model has to know what it is for
tool({ input: City, run: ({ city }) => city });

// @ts-expect-error a limit is in bytes
tool({ about: "x", input: City, run: ({ city }) => city, most: 400 });

// @ts-expect-error there is no such tool
call.outfit.wether({ city: "Berlin" });

// @ts-expect-error a model calls it with something else
call.outfit.weather({ town: "Berlin" });

// @ts-expect-error this prompt has no tools
call.plain.weather({ city: "Berlin" });

// @ts-expect-error neither has this one
call.inline.weather({ city: "Berlin" });

// @ts-expect-error this one has another one
call.season.weather({ city: "Berlin" });

export const broken = prompt({
  ...one,
  models: ["writer"],
  tools: {
    // @ts-expect-error a function is no tool
    weather: () => "sun",
  },
});
