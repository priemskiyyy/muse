import type { Prepared } from "src/types/internal/Prepared";
import { formatIssues } from "src/utils/internal/formatIssues";
import { MuseError } from "src/utils/MuseError";

/** What the schema of the input makes of what somebody gave. */
export const readInput = async (
  { name, prompt }: Prepared,
  given: unknown,
): Promise<unknown> => {
  const read = await prompt.input["~standard"].validate(given);

  if (read.issues !== undefined) {
    throw new MuseError(
      "bad input",
      `"${name}" does not take this. ${formatIssues(read.issues).join("; ")}`,
    );
  }

  return read.value;
};
