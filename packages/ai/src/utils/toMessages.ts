import type { Question, Toolbox } from "@priemskiyyy/muse";
import type { ModelMessage } from "ai";
import { readTurn } from "src/utils/readTurn";
import { toContent } from "src/utils/toContent";

const toRound = ({
  results,
  turn,
}: Toolbox["rounds"][number]): ModelMessage[] => [
  ...readTurn(turn),
  {
    role: "tool",
    content: results.map(({ id, name, text }) => ({
      type: "tool-result",
      toolCallId: id,
      toolName: name,
      output: { type: "text", value: text },
    })),
  },
];

export const toMessages = ({ say, tools }: Question): ModelMessage[] => [
  { role: "user", content: say.map(toContent) },
  ...(tools?.rounds ?? []).flatMap(toRound),
];
