import type { Question } from "@priemskiyyy/muse";
import { generateText, NoObjectGeneratedError } from "ai";
import type { LanguageModel } from "ai";
import type { Ending } from "src/types/Ending";
import type { Looks } from "src/types/Looks";
import { readAnswer } from "src/utils/readAnswer";
import { readLooks } from "src/utils/readLooks";
import { toSettings } from "src/utils/toSettings";

export const askAtOnce = async (
  model: LanguageModel,
  question: Question,
): Promise<Ending> => {
  let looks: Looks | null = null;

  try {
    const result = await generateText({
      ...toSettings(model, question),
      // Some providers say `stop` when they call a tool. Then the AI SDK looks for an answer, finds none and throws, and nothing else has the calls.
      onStepEnd: ({ response, toolCalls }) => {
        looks = readLooks(question, { messages: response.messages, toolCalls });
      },
    });

    return {
      status: "ended",
      finish: result.finishReason,
      raw: result.rawFinishReason,
      usage: result.usage,
      answer: await readAnswer(() => result.output),
      looks,
    };
  } catch (error) {
    if (!NoObjectGeneratedError.isInstance(error)) {
      return { status: "failed", error, hasWritten: false };
    }

    return {
      status: "ended",
      finish: error.finishReason ?? "other",
      raw: undefined,
      usage: error.usage,
      answer: null,
      looks,
    };
  }
};
