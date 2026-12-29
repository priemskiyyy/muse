import type { Question } from "@priemskiyyy/muse";
import type { ModelMessage, ToolSet, TypedToolCall } from "ai";
import type { Looks } from "src/types/Looks";

/** The calls of a model. A question without tools has none, whatever the model says. */
export const readLooks = (
  { tools }: Question,
  {
    messages,
    toolCalls,
  }: {
    messages: ModelMessage[];
    toolCalls: TypedToolCall<ToolSet>[];
  },
): Looks | null => {
  if (tools === undefined || toolCalls.length === 0) {
    return null;
  }

  return {
    turn: messages,
    calls: toolCalls.map((call) => {
      // It is typed as anything, and nobody has looked at it yet.
      const input: unknown = call.input;

      return { id: call.toolCallId, name: call.toolName, input };
    }),
  };
};
