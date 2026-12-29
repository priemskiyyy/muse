import type { AnswersByStatus } from "src/types/AnswersByStatus";
import type { Bill } from "src/types/Bill";

/**
 * One answer of every kind, for a screen or a function that has to do with all of them. A new status does not compile before it is in here, and then it is in your story, too.
 *
 * @example
 * ```ts
 * const answers = createAnswers({ title: "Moon", text: "It drifts away." });
 *
 * for (const answer of Object.values(answers)) {
 *   render(<Fact answer={answer} />);
 * }
 * ```
 */
export const createAnswers = <Data>(data: Data): AnswersByStatus<Data> => {
  const bill = (): Bill => ({
    cost: { usd: 0.0003, tokens: { in: 100, out: 50 } },
    attempts: [],
  });

  return {
    done: { status: "done", data, model: "writer", ...bill() },
    invalid: { status: "invalid", issues: ["text: Too long"], ...bill() },
    refused: { status: "refused", ...bill() },
    "cut off": { status: "cut off", ...bill() },
    "too expensive": {
      status: "too expensive",
      because: "budget",
      ...bill(),
    },
    unavailable: {
      status: "unavailable",
      because: "too busy",
      again: { in: "60s" },
      ...bill(),
    },
    running: { status: "running", until: new Date("2027-01-10T12:10:00Z") },
    stopped: { status: "stopped", ...bill() },
  };
};
