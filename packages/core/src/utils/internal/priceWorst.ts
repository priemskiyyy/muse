import type { Priced } from "src/types/internal/Priced";
import { MARKS } from "src/utils/internal/MARKS";
import { priceRequest } from "src/utils/internal/priceRequest";

/** The longest result that any of the tools may give, as a model gets it. */
const createLongest = ({ tools }: Priced) => {
  const bytes = Array.from(tools?.all.values() ?? [], (tool) => tool.bytes);

  return { id: "", name: "", text: "-".repeat(MARKS + Math.max(0, ...bytes)) };
};

/**
 * What one attempt may cost at most, in whole millionths of a dollar, or `null` when nobody knows. With tools, the worst is one call after the other, each with the longest result, and then the answer.
 */
export const priceWorst = (question: Priced) => {
  const longest = createLongest(question);

  const requests = Array.from(
    { length: (question.tools?.calls ?? 0) + 1 },
    (_, index) =>
      priceRequest(
        question,
        Array.from({ length: index }, () => ({ results: [longest] })),
      ),
  );

  return requests.reduce<number | null>((sum, worst) => {
    if (sum === null || worst === null) {
      return null;
    }

    return sum + worst;
  }, 0);
};
