import type { Question } from "@priemskiyyy/muse";
import { jsonSchema, Output } from "ai";
import type { LanguageModel } from "ai";
import { toMessages } from "src/utils/toMessages";
import { toTools } from "src/utils/toTools";

/** What a request needs, watched or not. */
export const toSettings = (model: LanguageModel, question: Question) => {
  const { json, maxTokens, prompt, signal, tools } = question;

  return {
    model,
    messages: toMessages(question),
    ...toTools(tools),
    // Some models answer at once when they get a schema, and never call a tool.
    ...(tools?.look === "must"
      ? {}
      : { output: Output.object({ schema: jsonSchema(json) }) }),
    maxOutputTokens: maxTokens,
    // Muse counts the money of every attempt, so it has to see every one.
    maxRetries: 0,
    abortSignal: signal,
    // Without the last two, a telemetry that somebody has registered gets every question and every answer.
    telemetry: {
      functionId: prompt,
      recordInputs: false,
      recordOutputs: false,
    },
  };
};
