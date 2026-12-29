type Call = { name: string; input: { [field: string]: unknown } };

/** Some providers take a call back only with the signature that they gave it. */
const SIGNATURE = "c2lnbmVk";

type Written = {
  text: string;
  /** `null` is for a stream that just ends. */
  finish: "stop" | "length" | "refused" | null;
  tokens: { in: number; out: number };
};

const toStream = (events: { [field: string]: unknown }[], last = "") => {
  const lines = events.map(
    (event) =>
      `${"type" in event ? `event: ${event.type}\n` : ""}data: ${JSON.stringify(event)}\n\n`,
  );

  return new Response(lines.join("") + last, {
    headers: { "content-type": "text/event-stream" },
  });
};

const split = (text: string) => {
  const half = Math.ceil(text.length / 2);

  return [text.slice(0, half), text.slice(half)];
};

const CHUNK = { id: "1", object: "chat.completion.chunk", created: 1 };

/** What OpenAI and all the ones that are like it write. */
const chat = ({ finish, text, tokens }: Written) => {
  const chunk = CHUNK;
  const model = "test";
  const reasons = { stop: "stop", length: "length", refused: "content_filter" };

  const deltas = split(text).map((content) => ({
    ...chunk,
    model,
    choices: [
      { index: 0, delta: { role: "assistant", content }, finish_reason: null },
    ],
  }));

  if (finish === null) {
    return toStream(deltas);
  }

  return toStream(
    [
      ...deltas,
      {
        ...chunk,
        model,
        choices: [{ index: 0, delta: {}, finish_reason: reasons[finish] }],
        usage: {
          prompt_tokens: tokens.in,
          completion_tokens: tokens.out,
          total_tokens: tokens.in + tokens.out,
        },
      },
    ],
    "data: [DONE]\n\n",
  );
};

const callInChat = ({ input, name }: Call, tokens: Written["tokens"]) =>
  toStream(
    [
      {
        ...CHUNK,
        model: "test",
        choices: [
          {
            index: 0,
            delta: {
              role: "assistant",
              tool_calls: [
                {
                  index: 0,
                  id: "call-1",
                  type: "function",
                  function: { name, arguments: JSON.stringify(input) },
                },
              ],
            },
            finish_reason: null,
          },
        ],
      },
      {
        ...CHUNK,
        model: "test",
        choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }],
        usage: {
          prompt_tokens: tokens.in,
          completion_tokens: tokens.out,
          total_tokens: tokens.in + tokens.out,
        },
      },
    ],
    "data: [DONE]\n\n",
  );

/** The same without a stream. */
const completion = ({ finish, text, tokens }: Written) =>
  Response.json({
    id: "1",
    object: "chat.completion",
    created: 1,
    model: "test",
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: text },
        finish_reason: finish === "refused" ? "content_filter" : finish,
      },
    ],
    usage: {
      prompt_tokens: tokens.in,
      completion_tokens: tokens.out,
      total_tokens: tokens.in + tokens.out,
    },
  });

/** What the other API of OpenAI writes. */
const responses = ({ finish, text, tokens }: Written) => {
  const response = { id: "1", object: "response", model: "test", output: [] };
  const item = { id: "2", type: "message", role: "assistant", content: [] };
  const place = { item_id: "2", output_index: 0, content_index: 0 };
  const reasons = { length: "max_output_tokens", refused: "content_filter" };

  const begun = [
    { type: "response.created", response },
    { type: "response.output_item.added", output_index: 0, item },
    ...split(text).map((delta) => ({
      type: "response.output_text.delta",
      ...place,
      delta,
    })),
  ];

  if (finish === null) {
    return toStream(begun);
  }

  const usage = {
    input_tokens: tokens.in,
    output_tokens: tokens.out,
    total_tokens: tokens.in + tokens.out,
  };

  if (finish === "stop") {
    return toStream([
      ...begun,
      {
        type: "response.completed",
        response: { ...response, status: "completed", usage },
      },
    ]);
  }

  return toStream([
    ...begun,
    {
      type: "response.incomplete",
      response: {
        ...response,
        status: "incomplete",
        incomplete_details: { reason: reasons[finish] },
        usage,
      },
    },
  ]);
};

const callInResponses = ({ input, name }: Call, tokens: Written["tokens"]) => {
  const response = { id: "1", object: "response", model: "test" };
  const place = { item_id: "2", output_index: 0 };
  const text = JSON.stringify(input);

  const item = {
    id: "2",
    type: "function_call",
    call_id: "call-1",
    name,
    arguments: text,
  };

  return toStream([
    { type: "response.created", response: { ...response, output: [] } },
    {
      type: "response.output_item.added",
      output_index: 0,
      item: { ...item, arguments: "" },
    },
    { type: "response.function_call_arguments.delta", ...place, delta: text },
    {
      type: "response.function_call_arguments.done",
      ...place,
      arguments: text,
    },
    { type: "response.output_item.done", output_index: 0, item },
    {
      type: "response.completed",
      response: {
        ...response,
        status: "completed",
        output: [item],
        usage: {
          input_tokens: tokens.in,
          output_tokens: tokens.out,
          total_tokens: tokens.in + tokens.out,
        },
      },
    },
  ]);
};

const gemini = ({ finish, text, tokens }: Written) => {
  const reasons = { stop: "STOP", length: "MAX_TOKENS", refused: "SAFETY" };

  const parts = split(text).map((half) => ({
    candidates: [
      { index: 0, content: { role: "model", parts: [{ text: half }] } },
    ],
  }));

  if (finish === null) {
    return toStream(parts);
  }

  return toStream([
    ...parts,
    {
      candidates: [{ index: 0, finishReason: reasons[finish] }],
      usageMetadata: {
        promptTokenCount: tokens.in,
        candidatesTokenCount: tokens.out,
        totalTokenCount: tokens.in + tokens.out,
      },
    },
  ]);
};

const callInGemini = ({ input, name }: Call, tokens: Written["tokens"]) =>
  toStream([
    {
      candidates: [
        {
          index: 0,
          content: {
            role: "model",
            parts: [
              {
                functionCall: { id: "call-1", name, args: input },
                thoughtSignature: SIGNATURE,
              },
            ],
          },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: tokens.in,
        candidatesTokenCount: tokens.out,
        totalTokenCount: tokens.in + tokens.out,
      },
    },
  ]);

/** What Anthropic writes. */
const messages = ({ finish, text, tokens }: Written) => {
  const reasons = {
    stop: "end_turn",
    length: "max_tokens",
    refused: "refusal",
  };

  const begun = [
    {
      type: "message_start",
      message: {
        id: "1",
        type: "message",
        role: "assistant",
        model: "test",
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: tokens.in, output_tokens: 1 },
      },
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    },
    ...split(text).map((half) => ({
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: half },
    })),
  ];

  if (finish === null) {
    return toStream(begun);
  }

  return toStream([
    ...begun,
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: reasons[finish], stop_sequence: null },
      usage: { output_tokens: tokens.out },
    },
    { type: "message_stop" },
  ]);
};

/** With a thought before the call, and its signature. */
const callInMessages = ({ input, name }: Call, tokens: Written["tokens"]) =>
  toStream([
    {
      type: "message_start",
      message: {
        id: "1",
        type: "message",
        role: "assistant",
        model: "test",
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: tokens.in, output_tokens: 1 },
      },
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "thinking", thinking: "", signature: "" },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "thinking_delta", thinking: "Hm" },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "signature_delta", signature: SIGNATURE },
    },
    { type: "content_block_stop", index: 0 },
    {
      type: "content_block_start",
      index: 1,
      content_block: { type: "tool_use", id: "call-1", name, input: {} },
    },
    {
      type: "content_block_delta",
      index: 1,
      delta: { type: "input_json_delta", partial_json: JSON.stringify(input) },
    },
    { type: "content_block_stop", index: 1 },
    {
      type: "message_delta",
      delta: { stop_reason: "tool_use", stop_sequence: null },
      usage: { output_tokens: tokens.out },
    },
    { type: "message_stop" },
  ]);

/** How a provider calls a tool, by the way in which it writes. */
export const CALLS = {
  anthropic: callInMessages,
  gemini: callInGemini,
  grok: callInResponses,
  openai: callInResponses,
  "openai-chat": callInChat,
  openrouter: callInChat,
};

/** The way in which a provider writes its answer, by the name of the adapter. */
export const PROTOCOLS = {
  anthropic: messages,
  gemini,
  grok: responses,
  openai: responses,
  "openai-chat": chat,
  openrouter: chat,
};

/** The adapters that do not say everything that their provider said. */
export const SHY = { cloudflare: chat, groq: chat, mistral: completion };
