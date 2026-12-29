import type { Answer, Run } from "@priemskiyyy/muse";

type Asked = { for: string; signal: AbortSignal };

/** The prompts of a `Muse` as the code sees them. Methods, because each prompt has an input of its own, and the types outside have checked it. */
export type LooseAsking = {
  ask: {
    [name: string]: {
      ask(
        input: unknown,
        options: { for?: string; signal: AbortSignal },
      ): Promise<Answer<unknown, Asked>>;
    }["ask"];
  };
  stream: {
    [name: string]: { stream(input: unknown): Run<unknown, unknown> }["stream"];
  };
};
