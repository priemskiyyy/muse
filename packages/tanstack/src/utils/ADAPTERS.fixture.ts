import { HTTPClient } from "@openrouter/sdk";
import type { AnyTextAdapter } from "@tanstack/ai";
import { createAnthropicChat } from "@tanstack/ai-anthropic";
import {
  createBedrockChat,
  createBedrockResponsesText,
} from "@tanstack/ai-bedrock";
import { createBytePlusText } from "@tanstack/ai-byteplus";
import { createCloudflareText } from "@tanstack/ai-cloudflare";
import { createGeminiChat } from "@tanstack/ai-gemini";
import { createGrokText } from "@tanstack/ai-grok";
import { createGroqText } from "@tanstack/ai-groq";
import { createMistralText } from "@tanstack/ai-mistral";
import { ollamaText } from "@tanstack/ai-ollama";
import {
  createOpenaiChat,
  createOpenaiChatCompletions,
} from "@tanstack/ai-openai";
import {
  createOpenRouterResponsesText,
  createOpenRouterText,
} from "@tanstack/ai-openrouter";

/** Every adapter that Muse says it knows, as a user has it: with a key, with the retries that it has by itself, and with the client that the documentation asks for. */
export const ADAPTERS: { [name: string]: () => AnyTextAdapter } = {
  anthropic: () => createAnthropicChat("claude-opus-4-8", "key"),
  bedrock: () => createBedrockChat("openai.gpt-oss-120b-1:0", "key"),
  "bedrock-responses": () =>
    createBedrockResponsesText("openai.gpt-oss-120b-1:0", "key"),
  byteplus: () => createBytePlusText("seed-1-6-250915", "key"),
  cloudflare: () =>
    createCloudflareText("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      accountId: "account",
      apiKey: "key",
    }),
  gemini: () => createGeminiChat("gemini-3.1-pro-preview", "key"),
  grok: () => createGrokText("grok-4.5", "key"),
  groq: () => createGroqText("openai/gpt-oss-120b", "key"),
  mistral: () => createMistralText("mistral-large-latest", "key"),
  ollama: () => ollamaText("llama3.3:latest"),
  openai: () => createOpenaiChat("gpt-5.2", "key"),
  "openai-chat": () => createOpenaiChatCompletions("gpt-5.2", "key"),
  openrouter: () =>
    createOpenRouterText("openai/gpt-5.2", "key", {
      httpClient: new HTTPClient(),
    }),
  "openrouter-responses": () =>
    createOpenRouterResponsesText("openai/gpt-5.2", "key", {
      httpClient: new HTTPClient(),
    }),
};
