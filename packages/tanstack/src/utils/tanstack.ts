import { toUnavailable } from "@priemskiyyy/muse";
import type { Model } from "@priemskiyyy/muse";
import type { TanstackOptions } from "src/types/TanstackOptions";
import { findLimit } from "src/utils/findLimit";
import { openLine } from "src/utils/openLine";
import { readReport } from "src/utils/readReport";
import { run } from "src/utils/run";
import { withDefaults } from "src/utils/withDefaults";

/**
 * An adapter of TanStack AI as a model for Muse. Options such as `temperature` belong to the adapter: `defaultModelOptions`.
 *
 * @example
 * ```ts
 * const muse = new Muse({
 *   models: { writer: tanstack({ adapter: openaiText("gpt-5-mini"), price: { in: 0.25, out: 2 } }) },
 *   prompts: { fact },
 * });
 * ```
 */
export const tanstack = (options: TanstackOptions): Model => {
  const { adapter, price } = options;
  const limit = findLimit(options);

  return {
    price,
    tools: true,
    ask: async (question) => {
      const line = openLine(question.signal);

      const modelOptions = withDefaults(
        adapter.defaultModelOptions,
        limit(question.maxTokens),
      );

      try {
        const report = await run({ adapter, line, modelOptions, question });
        const loss = line.getLoss();

        if (loss !== null && report.usages.length === 0) {
          return toUnavailable(loss);
        }

        // The request before that one was paid.
        if (loss !== null) {
          return { ...toUnavailable(loss), cost: { usd: null, tokens: null } };
        }

        return readReport(report, { isAnswered: line.isAnswered(), price });
      } finally {
        line.close();
      }
    },
  };
};
