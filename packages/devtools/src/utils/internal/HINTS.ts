import type { Diagnostic } from "@priemskiyyy/muse";

/** What a status means for whoever has written the prompt. */
export const HINTS: {
  [Status in Diagnostic["status"]]: {
    tone: "good" | "bad" | "quiet";
    text: string | null;
  };
} = {
  done: { tone: "good", text: null },
  stopped: { tone: "quiet", text: "Nobody waited for it any more." },
  running: {
    tone: "quiet",
    text: "Somebody else asks this question already. The answer comes later.",
  },
  invalid: {
    tone: "bad",
    text: "Every model said something that your schema or your checks did not take. A shorter schema helps, or a better model.",
  },
  refused: { tone: "bad", text: "The model did not want to answer that." },
  "cut off": {
    tone: "bad",
    text: "`maxTokens` of the prompt is too small for the answer.",
  },
  unavailable: {
    tone: "bad",
    text: "No provider has answered. The attempts say why.",
  },
  "too expensive": {
    tone: "bad",
    text: "The worst price was over a limit. `muse.quote` says what each model may cost.",
  },
  failed: {
    tone: "bad",
    text: "Something of yours has thrown: a tool, a check, or the store. Your code has got the error.",
  },
};
