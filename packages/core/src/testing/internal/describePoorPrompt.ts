import type { Diagnostic } from "src/types/Diagnostic";

/** Every model that nobody could pay any more, because nobody knows what the one before it has cost. Without a word about it a second model is only there when nobody needs it. */
export const describePoorPrompt = ({ attempts, prompt }: Diagnostic) =>
  attempts.flatMap((attempt, index) => {
    const before = attempts[index - 1];

    if (attempt.status !== "too expensive" || attempt.because !== "most") {
      return [];
    }

    if (before === undefined || before.cost.usd !== null) {
      return [];
    }

    return [
      `${prompt}: \`most\` is not enough to ask ${attempt.model} when ${before.model} breaks. Nobody knows then what ${before.model} has cost, so its worst price counts. Allow more than the worst prices of all models together, which \`muse.quote.${prompt}\` says, or lower \`maxTokens\`.`,
    ];
  });
