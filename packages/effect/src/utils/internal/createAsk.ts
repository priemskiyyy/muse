import { Effect } from "effect";
import type { LooseAsking } from "src/types/internal/LooseAsking";
import { toFailure } from "src/utils/internal/toFailure";

/** One question as an effect. Whoever interrupts the fiber stops the model, and what Muse throws is a defect. */
export const createAsk =
  (ask: NonNullable<LooseAsking["ask"][string]>) =>
  (input: unknown, options: { for?: string } = {}) =>
    Effect.promise((signal) => ask(input, { ...options, signal })).pipe(
      Effect.flatMap((answer) => {
        if (answer.status === "done") {
          return Effect.succeed(answer.data);
        }

        return toFailure(answer);
      }),
    );
