import type { AnyPrompt, Quote } from "@priemskiyyy/muse";
import type { Command } from "src/types/internal/Command";
import { CommandError } from "src/utils/internal/CommandError";
import { describeAnswer } from "src/utils/internal/describeAnswer";
import { formatUsd } from "src/utils/internal/formatUsd";
import { pick } from "src/utils/internal/pick";
import { readMost } from "src/utils/internal/readMost";
import { readQuestion } from "src/utils/internal/readQuestion";

const describeQuote = ({ model, most }: Quote) => {
  if (most === null) {
    return `${model}: nobody knows the price.`;
  }

  return `${model}: ${formatUsd(most.usd)} at most.`;
};

/** What a yes allows: every model as often as the prompt lets it try, and never more than its `most`. `null` when nobody knows. */
const findLimit = ({ most, repair = 0 }: AnyPrompt, quotes: Quote[]) => {
  const known = quotes.flatMap((quote) => {
    if (quote.most === null) {
      return [];
    }

    return [quote.most.usd];
  });

  // With a `most`, a model without a price is not asked.
  if (most === undefined && known.length < quotes.length) {
    return null;
  }

  const all = known.reduce((sum, usd) => sum + usd, 0) * (1 + repair);

  return { usd: Math.min(all, most?.usd ?? all) };
};

const describeYes = (limit: { usd: number } | null) => {
  if (limit === null) {
    return "Ask?";
  }

  return `Ask, for ${formatUsd(limit.usd)} at most?`;
};

export const ask: Command = {
  usage: "ask fact --topic space [--most 0.01]",
  about:
    'Asks one question. Says first what each attempt may cost, and waits for your yes. With --most it asks at once, and never spends more. A prompt that takes no fields gets its text or its JSON behind the name: muse ask title "It drifts away."',
  words: { least: 1, most: 2 },
  flags: ["most"],
  hasFields: true,
  run: async ({ complain, config, confirm, fields, flags, words }) => {
    const { muse } = config;
    const [name = "", text] = words;
    const prompt = pick(muse.prompts, name, "prompt");
    const input = readQuestion({ name, prompt }, { fields, text });
    const quotes = await pick(muse.quote, name, "prompt")(input);

    const limit =
      flags.most === undefined
        ? findLimit(prompt, quotes)
        : readMost(flags.most);

    if (flags.most === undefined) {
      for (const quote of quotes) {
        complain(describeQuote(quote));
      }

      const isSure = await confirm(describeYes(limit));

      if (isSure === null) {
        throw new CommandError(
          "nobody is here to say yes. Say what it may cost, in dollars, such as --most 0.01.",
        );
      }

      if (!isSure) {
        return { value: null, lines: ["Nobody was asked."], isFine: true };
      }
    }

    const { ask: all } = limit === null ? muse : muse.budget(limit);

    const answer = await pick(all, name, "prompt")(input);

    return {
      value: answer,
      lines: describeAnswer(answer),
      isFine: answer.status === "done",
    };
  },
};
