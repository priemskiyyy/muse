import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import type { ModelScene } from "@priemskiyyy/muse/testing";
import type { LanguageModel } from "ai";

/** What a provider answers. A `misfit` never fitted the schema, and only Claude says so. */
type Written = Pick<ModelScene, "tokens"> & {
  text: string;
  finish: "stop" | "length" | "refused" | "misfit";
  call?: ModelScene["call"];
};

type Provider = {
  create: (fetch: typeof globalThis.fetch) => LanguageModel;
  /** As one piece, or as a stream when that is what the request wants. */
  write: (written: Written, isStream: boolean) => Response;
};

type Event = { type: string; [field: string]: unknown };

const toStream = (events: Event[]) =>
  new Response(
    events
      .map(
        (event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`,
      )
      .join(""),
    { headers: { "content-type": "text/event-stream" } },
  );

const halve = (text: string) => {
  const half = Math.ceil(text.length / 2);

  return [text.slice(0, half), text.slice(half)];
};

const writeOpenAi: Provider["write"] = (
  { call, finish, text, tokens },
  isStream,
) => {
  const reasons = {
    stop: null,
    misfit: null,
    length: { reason: "max_output_tokens" },
    refused: { reason: "content_filter" },
  };

  const item =
    call === undefined
      ? {
          type: "message",
          id: "msg_1",
          role: "assistant",
          status: "completed",
          content: [{ type: "output_text", text, annotations: [] }],
        }
      : {
          type: "function_call",
          id: "fc_1",
          call_id: "call_1",
          name: call.name,
          arguments: JSON.stringify(call.input),
          status: "completed",
        };

  const response = {
    id: "resp_1",
    object: "response",
    created_at: 1,
    model: "gpt-5-mini",
    status: reasons[finish] === null ? "completed" : "incomplete",
    incomplete_details: reasons[finish],
    output: [item],
    usage: {
      input_tokens: tokens.in,
      input_tokens_details: { cached_tokens: 0 },
      output_tokens: tokens.out,
      output_tokens_details: { reasoning_tokens: 0 },
    },
  };

  if (!isStream) {
    return Response.json(response);
  }

  return toStream([
    { type: "response.created", response },
    { type: "response.output_item.added", output_index: 0, item },
    ...halve(text).map((delta) => ({
      type: "response.output_text.delta",
      item_id: "msg_1",
      output_index: 0,
      content_index: 0,
      delta,
    })),
    { type: "response.output_item.done", output_index: 0, item },
    { type: `response.${response.status}`, response },
  ]);
};

const writeAnthropic: Provider["write"] = (
  { call, finish, text, tokens },
  isStream,
) => {
  const reasons = {
    stop: call === undefined ? "end_turn" : "tool_use",
    misfit: "schema_enforcement_failed",
    length: "max_tokens",
    refused: "refusal",
  };

  const block =
    call === undefined
      ? { type: "text", text }
      : { type: "tool_use", id: "toolu_1", ...call };

  const stop_reason = reasons[finish];
  const usage = { input_tokens: tokens.in, output_tokens: tokens.out };

  const message = {
    type: "message",
    id: "msg_1",
    role: "assistant",
    model: "claude-haiku-5-5",
    content: [block],
    stop_reason,
    stop_sequence: null,
    usage,
  };

  if (!isStream) {
    return Response.json(message);
  }

  const deltas =
    call === undefined
      ? halve(text).map((part) => ({ type: "text_delta", text: part }))
      : halve(JSON.stringify(call.input)).map((partial_json) => ({
          type: "input_json_delta",
          partial_json,
        }));

  return toStream([
    {
      type: "message_start",
      message: { ...message, content: [], stop_reason: null },
    },
    {
      type: "content_block_start",
      index: 0,
      content_block:
        call === undefined ? { ...block, text: "" } : { ...block, input: {} },
    },
    ...deltas.map((delta) => ({
      type: "content_block_delta",
      index: 0,
      delta,
    })),
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason, stop_sequence: null },
      usage,
    },
    { type: "message_stop" },
  ]);
};

/** The real packages for two providers. Only `fetch` is played. */
export const PROVIDERS = {
  anthropic: {
    create: (fetch) =>
      createAnthropic({ apiKey: "test", fetch })("claude-haiku-5-5"),
    write: writeAnthropic,
  },
  openai: {
    create: (fetch) => createOpenAI({ apiKey: "test", fetch })("gpt-5-mini"),
    write: writeOpenAi,
  },
} satisfies { [name: string]: Provider };
