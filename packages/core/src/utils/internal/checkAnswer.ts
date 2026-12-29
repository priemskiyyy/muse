import type { Prepared } from "src/types/internal/Prepared";
import { formatIssues } from "src/utils/internal/formatIssues";

/** Takes what a model said out of its shape, and asks the schema, and then the `checks` about what only they know. */
export const checkAnswer = async (
  { prompt, shape }: Prepared,
  { input, raw }: { input: unknown; raw: unknown },
): Promise<{ data?: unknown; issues?: string[]; isOwn: boolean }> => {
  const read = await prompt.output["~standard"].validate(shape.unwrap(raw));

  if (read.issues !== undefined) {
    return { issues: formatIssues(read.issues), isOwn: false };
  }

  const data = read.value;

  const issues = (prompt.checks ?? []).flatMap(
    (check) => check({ input, data }) ?? [],
  );

  if (issues.length > 0) {
    return { issues, isOwn: true };
  }

  return { data, isOwn: true };
};
