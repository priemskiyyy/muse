import type { ModelOptions } from "src/types/ModelOptions";

type Limit = (tokens: number) => ModelOptions;

const plain: Limit = (max_tokens) => ({ max_tokens });
const chat: Limit = (max_completion_tokens) => ({ max_completion_tokens });
const responses: Limit = (max_output_tokens) => ({ max_output_tokens });
const gemini: Limit = (maxOutputTokens) => ({ maxOutputTokens });

/** How the adapters of TanStack AI want to hear the limit, by the `name` that they have. Nobody complains about the name of another one, it is only not read, so `limits.test.ts` looks at what each of them sends. */
export const LIMITS: { [adapter: string]: Limit } = {
  anthropic: plain,
  bedrock: chat,
  "bedrock-converse": chat,
  "bedrock-responses": responses,
  byteplus: plain,
  cloudflare: plain,
  gemini,
  grok: responses,
  groq: chat,
  mistral: plain,
  ollama: (num_predict) => ({ options: { num_predict } }),
  openai: responses,
  "openai-chat": chat,
  openrouter: (maxCompletionTokens) => ({ maxCompletionTokens }),
  "openrouter-responses": gemini,
};
