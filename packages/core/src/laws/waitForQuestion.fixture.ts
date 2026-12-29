import type { MockModel } from "src/types/MockModel";
import { expect, vi } from "vitest";

/** Until a model has been asked that often. No test guesses how long that takes. */
export const waitForQuestion = (
  { asked }: Pick<MockModel, "asked">,
  times = 1,
) => vi.waitFor(() => expect(asked).toHaveLength(times), { interval: 1 });
