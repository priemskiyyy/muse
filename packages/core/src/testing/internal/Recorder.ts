import { writeSlowly } from "src/mock/internal/writeSlowly";
import type { Embedder } from "src/types/Embedder";
import type { Model } from "src/types/Model";
import type { Tape } from "src/types/Tape";
import type { TapeLine } from "src/types/TapeLine";
import type { Unavailable } from "src/types/Unavailable";
import { createFree } from "src/utils/internal/createFree";
import { isEmbedder } from "src/utils/internal/isEmbedder";
import { SOON } from "src/utils/internal/SOON";
import { toCanonical } from "src/utils/internal/toCanonical";
import { toPrint } from "src/utils/internal/toPrint";
import { replaceModels } from "src/testing/internal/replaceModels";

const FREE = { in: 0, out: 0 };

type AnySaid = TapeLine["said"];

const MISSING: Unavailable = {
  status: "unavailable",
  because: "broken",
  again: { in: SOON },
  code: "not on the tape",
  cost: { usd: 0, tokens: null },
};

const isVectors = (
  said: AnySaid,
): said is Extract<AnySaid, { vectors: unknown }> => "vectors" in said;

/** A test sees what the answer has cost. Whoever records pays only for what is new. */
const toCost = ({ cost }: AnySaid, isPlaying: boolean) => {
  if (isPlaying) {
    return cost;
  }

  return createFree();
};

/** Nobody knows what the model costs, but a tape costs nothing. So it can be asked where there is a limit. */
const toPrice = <Price extends object>(
  price: Price | null,
  isPlaying: boolean,
) => {
  if (price === null && isPlaying) {
    return FREE;
  }

  return price;
};

/** Stands before every model of a `Muse`, and looks on the tape first. */
export class Recorder {
  #lines;
  #used = new Set<string>();

  constructor(lines: TapeLine[]) {
    this.#lines = new Map(lines.map((line) => [line.question, line]));
  }

  record: Tape["record"] = (muse, options) =>
    replaceModels(muse, this.#wrap(false), options);

  play: Tape["play"] = (muse, options) =>
    replaceModels(muse, this.#wrap(true), options);

  lines = () => {
    const toName = ({ model, prompt, question }: TapeLine) =>
      `${prompt} ${model} ${question}`;

    return [...this.#lines.values()].sort((one, other) =>
      toName(one).localeCompare(toName(other), "en"),
    );
  };

  used = () => this.lines().filter(({ question }) => this.#used.has(question));

  #wrap(isPlaying: boolean) {
    return (name: string, one: Model | Embedder) => {
      if (isEmbedder(one)) {
        return this.#wrapEmbedder(name, one, isPlaying);
      }

      return this.#wrapModel(name, one, isPlaying);
    };
  }

  #wrapModel(name: string, model: Model, isPlaying: boolean): Model {
    return {
      price: toPrice(model.price, isPlaying),
      tools: model.tools === true,
      ask: async (question) => {
        const { json, maxTokens, partial, prompt, say, tools } = question;

        const asked = await toPrint(
          toCanonical({
            name,
            say,
            json,
            maxTokens,
            tools: tools?.list,
            isOpen: tools?.isOpen,
            results: tools?.rounds.map(({ results }) => results),
          }),
        );

        const said = this.#find(asked);

        if (said !== null && !isVectors(said)) {
          if (said.status === "said" && partial !== undefined) {
            await writeSlowly(said.value, partial);
          }

          return { ...said, cost: toCost(said, isPlaying) };
        }

        if (isPlaying) {
          return MISSING;
        }

        const heard = await model.ask(question);

        if (heard.status !== "unavailable") {
          this.#keep({ question: asked, prompt, model: name, said: heard });
        }

        return heard;
      },
    };
  }

  #wrapEmbedder(name: string, model: Embedder, isPlaying: boolean): Embedder {
    return {
      price: toPrice(model.price, isPlaying),
      embed: async (question) => {
        const { texts } = question;
        const asked = await toPrint(toCanonical({ name, texts }));
        const said = this.#find(asked);

        if (said !== null && isVectors(said)) {
          return { ...said, cost: toCost(said, isPlaying) };
        }

        if (isPlaying) {
          return MISSING;
        }

        const heard = await model.embed(question);

        if (heard.status !== "unavailable") {
          const line = { question: asked, prompt: "embed", model: name };

          this.#keep({ ...line, said: heard });
        }

        return heard;
      },
    };
  }

  #find(question: string) {
    const line = this.#lines.get(question);

    if (line === undefined) {
      return null;
    }

    this.#used.add(question);

    return line.said;
  }

  #keep(line: TapeLine) {
    this.#used.add(line.question);
    this.#lines.set(line.question, line);
  }
}
