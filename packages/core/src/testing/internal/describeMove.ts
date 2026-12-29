import type { Move } from "src/types/internal/Move";

/** One line of a history, such as `fact asks writer: refused, after 3ms`. */
export const describeMove = (
  { after, fail }: Move,
  { model, prompt }: { model: string; prompt: string },
) => {
  const what = `${prompt} asks ${model}: ${fail ?? "a good answer"}`;

  if (after === null) {
    return what;
  }

  return `${what}, after ${after}`;
};
