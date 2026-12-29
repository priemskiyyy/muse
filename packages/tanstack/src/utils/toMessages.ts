import type { Question, Toolbox } from "@priemskiyyy/muse";
import type { ModelMessage } from "@tanstack/ai";
import { toContent } from "src/utils/toContent";
import { readTurn } from "src/utils/readTurn";

const toRound = ({
  results,
  turn,
}: Toolbox["rounds"][number]): ModelMessage[] => [
  ...readTurn(turn),
  ...results.map(({ id, text }): ModelMessage => ({
    role: "tool",
    toolCallId: id,
    content: text,
  })),
];

export const toMessages = ({ say, tools }: Question): ModelMessage[] => [
  { role: "user", content: say.map(toContent) },
  ...(tools?.rounds ?? []).flatMap(toRound),
];
