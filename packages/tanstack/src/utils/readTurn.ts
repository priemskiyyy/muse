import type { ModelMessage } from "@tanstack/ai";
import { readField } from "src/utils/readField";

/** Muse gives back what it got from us, or what a file has kept of it. */
const isTurn = (turn: unknown): turn is ModelMessage[] =>
  Array.isArray(turn) &&
  turn.length > 0 &&
  turn.every((message: unknown) => readField(message, "role") === "assistant");

/** What the model said, out of what Muse has kept for us. It holds more than the calls, such as the signature of a thought. */
export const readTurn = (turn: unknown) => {
  if (!isTurn(turn)) {
    throw new TypeError("This turn is not one of the adapter for TanStack AI.");
  }

  return turn;
};
