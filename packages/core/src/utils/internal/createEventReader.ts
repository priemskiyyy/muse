import type { PublicShown } from "src/types/internal/PublicShown";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import type { PublicEvent } from "src/types/internal/PublicEvent";
import { applyPatch } from "src/utils/internal/applyPatch";
import { isFields } from "src/utils/internal/isFields";
import { isPublicAnswer } from "src/utils/internal/isPublicAnswer";
import { parseJson } from "src/utils/internal/parseJson";

const FIELD = "data: ";

const isWriting = (
  value: unknown,
): value is Extract<PublicEvent, { status: "writing" }> =>
  isFields(value) &&
  value["status"] === "writing" &&
  typeof value["keep"] === "number" &&
  typeof value["add"] === "string";

/** Takes the text of a stream in any pieces. It shows what grows, and gives the answer once it is there and whole. */
export const createEventReader = (show: (shown: PublicShown) => void) => {
  let rest = "";
  let text = "";

  return (piece: string): AnyPublicAnswer | null => {
    const events = `${rest}${piece}`.split("\n\n");

    // The last one is not whole yet.
    rest = events.splice(-1).join("");

    for (const event of events) {
      // The others are comments, so that nobody closes a silent line.
      const value = event.startsWith(FIELD)
        ? parseJson(event.slice(FIELD.length))
        : null;

      if (isPublicAnswer(value)) {
        return value;
      }

      if (isWriting(value)) {
        text = applyPatch(text, value);
        show({ partial: parseJson(text), isRestarted: value.isRestarted });
      }
    }

    return null;
  };
};
