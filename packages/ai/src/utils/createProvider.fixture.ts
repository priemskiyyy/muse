import type {
  LanguageModelV4CallOptions,
  LanguageModelV4Content,
  LanguageModelV4FinishReason,
  LanguageModelV4StreamPart,
  LanguageModelV4ToolCall,
  LanguageModelV4Usage,
} from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

type Tokens = { in: number; out: number; read?: number; write?: number };

type Call = { name: string; input: string };

/** What the provider does. `breaks` throws after a part of the text, and `ends` closes the stream without a word. With `calls` it thinks and calls them, and says its text when there is a result in the question. */
export type Act =
  | {
      text: string;
      calls?: Call[];
      finish: LanguageModelV4FinishReason["unified"];
      /** What the provider calls the reason. */
      raw?: string;
      tokens: Tokens | null;
    }
  | { throws: unknown }
  | { text: string; breaks: unknown }
  | { text: string; ends: true }
  | "silent";

const toUsage = (tokens: Tokens | null): LanguageModelV4Usage => ({
  inputTokens: {
    total: tokens?.in,
    noCache: undefined,
    cacheRead: tokens?.read,
    cacheWrite: tokens?.write,
  },
  outputTokens: { total: tokens?.out, text: undefined, reasoning: undefined },
});

const write = (text: string): LanguageModelV4StreamPart[] => {
  if (text === "") {
    return [];
  }

  const half = Math.ceil(text.length / 2);

  return [
    { type: "text-start", id: "1" },
    { type: "text-delta", id: "1", delta: text.slice(0, half) },
    { type: "text-delta", id: "1", delta: text.slice(half) },
    { type: "text-end", id: "1" },
  ];
};

/** Some providers take a thought back only with its signature. */
const SIGNED = { provider: { signature: "signed" } };

const toCalls = (calls: Call[]): LanguageModelV4ToolCall[] =>
  calls.map(({ input, name }, index) => ({
    type: "tool-call",
    toolCallId: `${index}`,
    toolName: name,
    input,
    providerMetadata: SIGNED,
  }));

const toContent = (act: Extract<Act, { finish: string }>) => {
  if (act.calls !== undefined) {
    return [
      { type: "reasoning", text: "Hm", providerMetadata: SIGNED },
      ...toCalls(act.calls),
    ] satisfies LanguageModelV4Content[];
  }

  if (act.text === "") {
    return [];
  }

  return [{ type: "text", text: act.text }] satisfies LanguageModelV4Content[];
};

const think = (calls: Call[]): LanguageModelV4StreamPart[] => [
  { type: "reasoning-start", id: "2" },
  { type: "reasoning-delta", id: "2", delta: "Hm" },
  { type: "reasoning-end", id: "2", providerMetadata: SIGNED },
  ...toCalls(calls),
];

const toParts = (act: Exclude<Act, "silent" | { throws: unknown }>) => {
  const begin: LanguageModelV4StreamPart[] = [
    { type: "stream-start", warnings: [] },
    ...write(act.text),
  ];

  if ("ends" in act) {
    return begin;
  }

  if ("breaks" in act) {
    return [
      ...begin,
      { type: "error", error: act.breaks },
    ] satisfies LanguageModelV4StreamPart[];
  }

  return [
    ...begin,
    ...(act.calls === undefined ? [] : think(act.calls)),
    {
      type: "finish",
      finishReason: { unified: act.finish, raw: act.raw },
      usage: toUsage(act.tokens),
    },
  ] satisfies LanguageModelV4StreamPart[];
};

const waitForStop = ({ abortSignal }: LanguageModelV4CallOptions) =>
  new Promise<never>((_, reject) => {
    abortSignal?.addEventListener("abort", () => {
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

/** A provider for the AI SDK that does what it is told, and remembers what it was asked. */
export const createProvider = (act: Act, provider = "mock-provider") => {
  const requests: LanguageModelV4CallOptions[] = [];

  const begin = async (request: LanguageModelV4CallOptions) => {
    requests.push(request);

    if (act === "silent") {
      return waitForStop(request);
    }

    if ("throws" in act) {
      throw act.throws;
    }

    const hasResults = request.prompt.some(({ role }) => role === "tool");

    if ("calls" in act && hasResults) {
      const { text, tokens } = act;

      return { text, tokens, finish: "stop" } satisfies Act;
    }

    if ("calls" in act) {
      return { ...act, text: "" };
    }

    return act;
  };

  const model = new MockLanguageModelV4({
    provider,
    supportedUrls: { "image/*": [/^https:/] },
    doGenerate: async (request) => {
      const does = await begin(request);

      if (!("finish" in does)) {
        throw "breaks" in does ? does.breaks : new TypeError("terminated");
      }

      return {
        content: toContent(does),
        finishReason: { unified: does.finish, raw: does.raw },
        usage: toUsage(does.tokens),
        warnings: [],
      };
    },
    doStream: async (request) => {
      const chunks = toParts(await begin(request));

      return { stream: simulateReadableStream({ chunks }) };
    },
  });

  return { model, requests };
};
