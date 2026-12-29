import { modelMessageSchema } from "ai";
import type { ModelMessage } from "ai";

/**
 * What the model said, out of what Muse has kept for us. Some providers want back more than the calls, such as the signature of a thought, and that is in there.
 *
 * The AI SDK has answered a call that it could not read. Muse does that itself, so that answer is left out.
 */
export const readTurn = (turn: unknown): ModelMessage[] =>
  modelMessageSchema
    .array()
    .parse(turn)
    .filter(({ role }) => role === "assistant");
