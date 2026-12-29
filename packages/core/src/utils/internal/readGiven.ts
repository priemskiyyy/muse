import type { AnyPrompt } from "src/types/AnyPrompt";
import { dropUnread } from "src/utils/internal/dropUnread";
import { formatIssues } from "src/utils/internal/formatIssues";
import { readBody } from "src/utils/internal/readBody";

export const readGiven = async (
  request: Request,
  { input }: AnyPrompt,
): Promise<
  | { given: unknown; issues?: undefined }
  | { given?: undefined; issues: string[] }
> => {
  const body = await readBody(request);

  if (body === null) {
    return { issues: ["Send JSON, and say so with `content-type`"] };
  }

  const read = await input["~standard"].validate(body.value);

  if (read.issues !== undefined) {
    return { issues: formatIssues(read.issues) };
  }

  // Muse reads it again, so it gets what was sent, and not what the schema has made of it.
  const given = await dropUnread(input, {
    given: body.value,
    read: read.value,
  });

  return { given };
};
