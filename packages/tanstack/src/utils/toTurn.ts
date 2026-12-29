import type { ModelMessage } from "@tanstack/ai";

/** What the model said last, as JSON. A date in it would come back from a file as a text, and no provider asks for it. */
export const toTurn = (messages: ModelMessage[]) =>
  messages.map(({ createdAt: _, ...message }) => message);
