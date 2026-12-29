import type { AskOptions } from "src/types/AskOptions";
import type { Budget } from "src/types/Budget";
import type { Costs } from "src/types/Costs";
import type { Diagnostic } from "src/types/Diagnostic";
import type { EmbedOptions } from "src/types/EmbedOptions";
import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Inquiry } from "src/types/internal/Inquiry";
import type { Prepared } from "src/types/internal/Prepared";
import type { Keeping } from "src/types/Keeping";
import type { Model } from "src/types/Model";
import type { Quote } from "src/types/Quote";
import type { Store } from "src/types/Store";
import { askKept } from "src/utils/internal/askKept";
import { askPrompt } from "src/utils/internal/askPrompt";
import { createEmbedPrompt } from "src/utils/internal/createEmbedPrompt";
import { createFree } from "src/utils/internal/createFree";
import { Crowd } from "src/utils/internal/Crowd";
import { isDone } from "src/utils/internal/isDone";
import { Lease } from "src/utils/internal/Lease";
import { MICRO } from "src/utils/internal/MICRO";
import { preparePrompt } from "src/utils/internal/preparePrompt";
import { priceWorst } from "src/utils/internal/priceWorst";
import { readInput } from "src/utils/internal/readInput";
import { Screen } from "src/utils/internal/Screen";
import { startRun } from "src/utils/internal/startRun";
import { Tally } from "src/utils/internal/Tally";
import { toCanonical } from "src/utils/internal/toCanonical";
import { toCostLines } from "src/utils/internal/toCostLines";
import { toPlainParts } from "src/utils/internal/toPlainParts";
import { toKey } from "src/utils/internal/toKey";
import { toPrint } from "src/utils/internal/toPrint";
import { Value } from "src/utils/internal/Value";

/** As many as somebody wants to look at. A log can keep the others. */
const REMEMBERED = 100;

type Noted = { answer: AnyAnswer; store: Keeping | null };

/** Where every question comes in, and where it is written down when it is over. */
export class Desk {
  #costs;
  #crowd = new Crowd();
  #embedders;
  #diagnostics = new Value<Diagnostic[]>([]);
  #now;
  #store;

  constructor({
    costs,
    embedders,
    now,
    store,
  }: {
    costs: Costs | null;
    embedders: { [name: string]: Model };
    now: () => number;
    store: Store | undefined;
  }) {
    this.#costs = costs;
    this.#embedders = embedders;
    this.#now = now;
    this.#store = store;
  }

  get diagnostics() {
    const { get, subscribe } = this.#diagnostics;

    return { get, subscribe };
  }

  async ask(
    prepared: Prepared,
    given: unknown,
    { for: purpose, signal }: AskOptions,
    budget: Budget | null,
  ) {
    const input = await readInput(prepared, given);
    const question = { prepared, input, budget, now: this.#now, screen: null };

    if (purpose === undefined) {
      return this.#note(prepared, (tally) =>
        this.#ask({ ...question, signal, tally }),
      );
    }

    const key = `${prepared.name}:${purpose}`;
    // Whoever comes first is first. A fingerprint takes its time, and then nobody knows who of two it is.
    const text = toCanonical(given);

    return this.#crowd.join({
      budget,
      key,
      name: prepared.name,
      signal,
      text,
      ask: (stopped) =>
        this.#note(prepared, (tally) =>
          this.#askKept({ ...question, signal: stopped, tally }, { key, text }),
        ),
    });
  }

  stream(
    prepared: Prepared,
    given: unknown,
    { signal }: AskOptions,
    budget: Budget | null,
  ) {
    const [{ name }] = prepared.models;

    return startRun({
      model: name,
      signal,
      ask: async ({ show, signal: stopped }) => {
        const input = await readInput(prepared, given);
        const screen = new Screen(show);
        const question = { prepared, input, budget, now: this.#now, screen };

        return this.#note(prepared, (tally) =>
          this.#ask({ ...question, signal: stopped, tally }),
        );
      },
    });
  }

  async embed(
    texts: string[],
    { signal, ...options }: EmbedOptions,
    budget: Budget | null,
  ): Promise<AnyAnswer> {
    const prepared = preparePrompt(
      "embed",
      createEmbedPrompt(options),
      this.#embedders,
    );

    const [{ name: model }] = prepared.models;

    if (texts.length === 0) {
      return {
        status: "done",
        data: [],
        model,
        cost: createFree(),
        attempts: [],
      };
    }

    return this.ask(prepared, texts, { signal }, budget);
  }

  async quote(prepared: Prepared, given: unknown): Promise<Quote[]> {
    const { models, prompt, shape, tools } = prepared;
    const { maxTokens } = prompt;
    const { json } = shape;
    const input = await readInput(prepared, given);

    const say = toPlainParts(prompt.write(input), {
      hasTools: tools !== null,
    });

    return models.map(({ model: { price }, name }) => {
      const worst = priceWorst({ price, say, json, maxTokens, tools });

      return {
        model: name,
        most: worst === null ? null : { usd: worst / MICRO },
      };
    });
  }

  async #ask(question: Omit<Inquiry, "claim">): Promise<Noted> {
    const { answer } = await askPrompt({
      ...question,
      claim: async () => null,
    });

    return { answer, store: null };
  }

  async #askKept(
    question: Omit<Inquiry, "claim">,
    { key, text }: { key: string; text: string },
  ): Promise<Noted> {
    const { prepared } = question;
    const store = this.#store;

    if (store === undefined) {
      return this.#ask(question);
    }

    return askKept({
      input: question.input,
      prepared,
      signal: question.signal,
      lease: new Lease({
        key: await toKey(key),
        print: await toPrint(text),
        store,
        now: this.#now,
        timeout: prepared.timeout,
      }),
      ask: (claim) => askPrompt({ ...question, claim }),
    });
  }

  /** Writes down what came of a question, and no word of it. */
  async #note(
    prepared: Prepared,
    ask: (tally: Tally) => Promise<Noted>,
  ): Promise<AnyAnswer> {
    const start = this.#now();
    const tally = new Tally(prepared.most);

    const write = async ({
      status,
      store,
    }: Pick<Diagnostic, "status" | "store">) => {
      const at = this.#now();
      const { attempts, cost } = tally.bill();

      const one: Diagnostic = {
        at,
        prompt: prepared.name,
        status,
        took: at - start,
        store,
        costs: await this.#keepCosts(toCostLines(prepared.name, attempts)),
        cost,
        attempts,
      };

      this.#diagnostics.set([
        ...this.#diagnostics.get().slice(1 - REMEMBERED),
        one,
      ]);
    };

    try {
      const { answer, store } = await ask(tally);

      await write({ status: answer.status, store });

      return answer;
    } catch (error) {
      // Whatever threw, the models before it want their money.
      await write({ status: "failed", store: null });

      throw error;
    }
  }

  async #keepCosts(
    lines: ReturnType<typeof toCostLines>,
  ): Promise<Diagnostic["costs"]> {
    if (this.#costs === null || lines.length === 0) {
      return null;
    }

    if (await isDone(this.#costs.add(lines))) {
      return "kept";
    }

    return "broken";
  }
}
