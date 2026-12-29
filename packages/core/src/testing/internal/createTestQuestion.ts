import type { Question } from "src/types/Question";

const FIELD = { type: "string" };

/** A question for an adapter. Its answer has a title and a text. */
export const createTestQuestion = (more: Partial<Question> = {}): Question => ({
  prompt: "fact",
  say: [{ type: "text", text: "One fact about space" }],
  json: {
    type: "object",
    properties: { title: FIELD, text: FIELD },
    required: ["title", "text"],
    additionalProperties: false,
  },
  maxTokens: 100,
  signal: new AbortController().signal,
  ...more,
});
