import type { Part } from "src/types/Part";
import { toPlainParts } from "src/utils/internal/toPlainParts";
import { say } from "src/utils/say";
import { untrusted } from "src/utils/untrusted";

const WRONG = "Your last answer was wrong.";

const list = (issues: string[]) =>
  issues.map((issue) => `- ${issue}`).join("\n");

/** What a model is told about its own mistake. Its last answer may repeat what somebody planted in the question, so it is data, too, and so is what a schema quotes from it. */
export const toRepair = ({
  issues,
  isOwn,
  raw,
}: {
  issues: string[];
  isOwn: boolean;
  raw?: unknown;
}) => {
  const last: Part[] =
    raw === undefined
      ? []
      : [say("Your last answer was:"), untrusted(JSON.stringify(raw))];

  const wrong: Part[] = isOwn
    ? [say(`${WRONG} Fix this and answer again:\n${list(issues)}`)]
    : [
        say(`${WRONG} Fix what this list says, and answer again:`),
        untrusted(list(issues)),
      ];

  return toPlainParts([...last, ...wrong]);
};
