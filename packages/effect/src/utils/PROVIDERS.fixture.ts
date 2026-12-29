import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai";
import {
  OpenAiClient as CompatClient,
  OpenAiLanguageModel as CompatLanguageModel,
} from "@effect/ai-openai-compat";
import {
  OpenRouterClient,
  OpenRouterLanguageModel,
} from "@effect/ai-openrouter";
import type { Tokens } from "@priemskiyyy/muse";
import { Context, Layer, Redacted } from "effect";
import type { LanguageModel } from "effect/ai";
import type { HttpClient } from "effect/http";
import type { ModelOptions } from "src/types/ModelOptions";

type Written = {
  text: string;
  finish: "stop" | "length" | "refused";
  tokens: Tokens;
};

type Provider = {
  layer: Layer.Layer<LanguageModel.LanguageModel, never, HttpClient.HttpClient>;
  limit: ModelOptions["limit"];
  /** Where the limit stands in the request. */
  field: string;
  /** What it answers, as it goes over the line. */
  write: (written: Written) => Response;
};

const apiKey = Redacted.make("test");

const writeAnthropic = ({ finish, text, tokens }: Written) => {
  const reasons = {
    stop: "end_turn",
    length: "max_tokens",
    refused: "refusal",
  };

  return Response.json({
    id: "1",
    type: "message",
    role: "assistant",
    model: "claude-haiku-5-5",
    content: text === "" ? [] : [{ type: "text", text, citations: null }],
    context_management: null,
    container: null,
    stop_reason: reasons[finish],
    stop_sequence: null,
    usage: {
      cache_creation: null,
      cache_creation_input_tokens: null,
      cache_read_input_tokens: null,
      inference_geo: null,
      input_tokens: tokens.in,
      output_tokens: tokens.out,
      server_tool_use: null,
      service_tier: null,
    },
  });
};

const writeOpenAi = ({ finish, text, tokens }: Written) => {
  const reasons = {
    stop: null,
    length: { reason: "max_output_tokens" },
    refused: { reason: "content_filter" },
  };

  return Response.json({
    id: "1",
    object: "response",
    created_at: 1,
    model: "gpt-5-mini",
    status: finish === "stop" ? "completed" : "incomplete",
    incomplete_details: reasons[finish],
    error: null,
    instructions: null,
    metadata: {},
    parallel_tool_calls: true,
    tool_choice: "auto",
    tools: [],
    temperature: 1,
    top_p: 1,
    output: [
      {
        id: "2",
        type: "message",
        role: "assistant",
        status: finish === "stop" ? "completed" : "incomplete",
        content: [{ type: "output_text", text, annotations: [], logprobs: [] }],
      },
    ],
    usage: {
      input_tokens: tokens.in,
      input_tokens_details: { cached_tokens: 0 },
      output_tokens: tokens.out,
      output_tokens_details: { reasoning_tokens: 0 },
      total_tokens: tokens.in + tokens.out,
    },
  });
};

const writeChat = ({ finish, text, tokens }: Written) =>
  Response.json({
    id: "1",
    object: "chat.completion",
    created: 1,
    model: "test",
    system_fingerprint: null,
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: text, refusal: null },
        logprobs: null,
        finish_reason: finish === "refused" ? "content_filter" : finish,
      },
    ],
    usage: {
      prompt_tokens: tokens.in,
      completion_tokens: tokens.out,
      total_tokens: tokens.in + tokens.out,
    },
  });

/** The real packages of Effect. Only the line behind them is not real. */
export const PROVIDERS = {
  anthropic: {
    layer: AnthropicLanguageModel.layer({ model: "claude-haiku-5-5" }).pipe(
      Layer.provide(AnthropicClient.layer({ apiKey })),
    ),
    limit: (max_tokens) =>
      Context.make(AnthropicLanguageModel.Config, { max_tokens }),
    field: "max_tokens",
    write: writeAnthropic,
  },
  openai: {
    layer: OpenAiLanguageModel.layer({ model: "gpt-5-mini" }).pipe(
      Layer.provide(OpenAiClient.layer({ apiKey })),
    ),
    limit: (max_output_tokens) =>
      Context.make(OpenAiLanguageModel.Config, { max_output_tokens }),
    field: "max_output_tokens",
    write: writeOpenAi,
  },
  "openai-compat": {
    layer: CompatLanguageModel.layer({ model: "test" }).pipe(
      Layer.provide(CompatClient.layer({ apiKey })),
    ),
    limit: (max_output_tokens) =>
      Context.make(CompatLanguageModel.Config, { max_output_tokens }),
    field: "max_tokens",
    write: writeChat,
  },
  openrouter: {
    layer: OpenRouterLanguageModel.layer({ model: "openai/gpt-5-mini" }).pipe(
      Layer.provide(OpenRouterClient.layer({ apiKey })),
    ),
    limit: (max_tokens) =>
      Context.make(OpenRouterLanguageModel.Config, { max_tokens }),
    field: "max_tokens",
    write: writeChat,
  },
} satisfies { [name: string]: Provider };
