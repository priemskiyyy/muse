import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";

/** What a stranger may hear of an answer: no price, no model and no issue. */
export const toPublic = (answer: AnyAnswer): AnyPublicAnswer => {
  if (answer.status === "done") {
    return { status: "done", data: answer.data };
  }

  if (answer.status === "unavailable") {
    return { status: "unavailable", again: answer.again };
  }

  if (answer.status === "running") {
    const seconds = Math.ceil((answer.until.getTime() - Date.now()) / 1_000);

    // Not the date, because the clock of a stranger may be wrong.
    return { status: "running", again: { in: `${Math.max(1, seconds)}s` } };
  }

  return { status: answer.status };
};
