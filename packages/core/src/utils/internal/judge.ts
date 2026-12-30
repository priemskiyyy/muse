import type { Answered } from "src/types/internal/Answered";
import type { Outcome } from "src/types/internal/Outcome";
import type { Prepared } from "src/types/internal/Prepared";
import { checkAnswer } from "src/utils/internal/checkAnswer";

const NO_JSON = "The answer is not JSON";
const GUESSED = "No tool has run before the answer";

export const judge = async (
  prepared: Prepared,
  { heard, input }: { heard: Answered; input: unknown },
): Promise<Outcome> => {
  if (heard.status === "garbled") {
    return { status: "invalid", issues: [NO_JSON], isOwn: true };
  }

  if (heard.status === "guessed") {
    return { status: "invalid", issues: [GUESSED], isOwn: true };
  }

  if (heard.status === "unavailable") {
    const { again, because } = heard;

    return { status: "unavailable", because, again };
  }

  if (heard.status === "too expensive") {
    return { status: "too expensive", because: heard.because };
  }

  if (heard.status !== "said") {
    return { status: heard.status };
  }

  // As the model said it, and not as it comes out of the shape. A store has no word for a field that is not there.
  const raw = heard.value ?? null;
  const { data, isOwn, issues } = await checkAnswer(prepared, { input, raw });

  if (issues !== undefined) {
    return { status: "invalid", issues, isOwn, raw };
  }

  return { status: "done", data, raw };
};
