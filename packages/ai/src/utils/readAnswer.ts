import type { Ending } from "src/types/Ending";

type Answer = Extract<Ending, { status: "ended" }>["answer"];

/** The AI SDK throws when there is no answer in what the model wrote. Why that is says the reason, and not the error. */
export const readAnswer = async (read: () => unknown): Promise<Answer> => {
  try {
    return { value: await read() };
  } catch {
    return null;
  }
};
