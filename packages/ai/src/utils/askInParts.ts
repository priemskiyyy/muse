import type { Question } from "@priemskiyyy/muse";
import { streamText } from "ai";
import type { LanguageModel } from "ai";
import type { Ending } from "src/types/Ending";
import { readAnswer } from "src/utils/readAnswer";
import { readLooks } from "src/utils/readLooks";
import { toSettings } from "src/utils/toSettings";

export const askInParts = async (
  model: LanguageModel,
  question: Question,
  show: (value: unknown) => void,
): Promise<Ending> => {
  const errors: unknown[] = [];

  let hasWritten = false;

  const result = streamText({
    ...toSettings(model, question),
    // The only place that says what went wrong. Without it, the question would also be in the log.
    onError: ({ error }) => {
      errors.push(error);
    },
  });

  try {
    for await (const value of result.partialOutputStream) {
      hasWritten = true;
      show(value);
    }

    if (errors.length > 0) {
      return { status: "failed", error: errors[0], hasWritten };
    }

    return {
      status: "ended",
      finish: await result.finishReason,
      raw: await result.rawFinishReason,
      usage: await result.usage,
      answer: await readAnswer(() => result.output),
      looks: readLooks(question, {
        messages: await result.responseMessages,
        toolCalls: await result.toolCalls,
      }),
    };
  } catch (error) {
    return { status: "failed", error, hasWritten };
  }
};
