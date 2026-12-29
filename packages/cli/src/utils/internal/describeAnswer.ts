import type { Answer } from "@priemskiyyy/muse";
import { alignColumns } from "src/utils/internal/alignColumns";
import { formatTime } from "src/utils/internal/formatTime";
import { formatUsd } from "src/utils/internal/formatUsd";
import { toJson } from "src/utils/internal/toJson";

/** What somebody can do about it is not in the status itself. */
const WHY: { [Status in "refused" | "cut off"]: string[] } = {
  refused: ["  the model did not want to answer that"],
  "cut off": ["  `maxTokens` of the prompt is too small for the answer"],
};

const describeData = (data: unknown) => {
  if (typeof data === "string") {
    return data.split("\n");
  }

  return toJson(data).split("\n");
};

const describeBody = (answer: Answer<unknown>) => {
  if (answer.status === "done") {
    return describeData(answer.data);
  }

  if (answer.status === "invalid") {
    return answer.issues.map((issue) => `  ${issue}`);
  }

  if (answer.status === "unavailable") {
    return [`  ${answer.because}, try again in ${answer.again.in}`];
  }

  if (answer.status === "too expensive") {
    return [`  because of ${answer.because}`];
  }

  return WHY[answer.status];
};

const describeAttempt = (attempt: Answer<unknown>["attempts"][number]) => {
  const { cost, model, status, took } = attempt;
  const why = "because" in attempt ? `${status}, ${attempt.because}` : status;
  const code = "code" in attempt ? ` (${attempt.code})` : "";

  return [model, `${why}${code}`, formatUsd(cost.usd), formatTime(took)];
};

/** What came of a question, for the one who has asked it. */
export const describeAnswer = (answer: Answer<unknown>) => {
  const { attempts, cost, status } = answer;

  return [
    ...describeBody(answer),
    `${status}, for ${formatUsd(cost.usd)}`,
    ...alignColumns(attempts.map(describeAttempt)).map((line) => `  ${line}`),
  ];
};
