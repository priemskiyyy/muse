import type { Attempt } from "src/types/Attempt";
import type { Answered } from "src/types/internal/Answered";
import type { ToolUse } from "src/types/ToolUse";

/** One line of the bill. */
export const toAttempt = (
  heard: Answered,
  {
    isGood,
    ...seen
  }: { isGood: boolean; model: string; took: number; tools?: ToolUse[] },
): Attempt => {
  const { cost, status } = heard;

  if (status === "unavailable") {
    const { because, code } = heard;

    return {
      ...seen,
      status,
      because,
      ...(code === undefined ? {} : { code }),
      cost,
    };
  }

  if (status === "too expensive") {
    return { ...seen, status, because: heard.because, cost };
  }

  if (status === "guessed" || (status === "said" && !isGood)) {
    return { ...seen, status: "invalid", cost };
  }

  return { ...seen, status, cost };
};
