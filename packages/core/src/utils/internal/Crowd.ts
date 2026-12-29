import type { Budget } from "src/types/Budget";
import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import { createFree } from "src/utils/internal/createFree";
import { createStopped } from "src/utils/internal/createStopped";
import { hasLeft } from "src/utils/internal/hasLeft";
import { isOver } from "src/utils/internal/isOver";
import { MuseError } from "src/utils/MuseError";

/** One question that several calls wait for. */
type Shared = {
  /** What was asked, as one text. */
  text: string;
  /** Of the first one, who pays. */
  budget: Budget | null;
  answer: Promise<AnyAnswer>;
  stop: AbortController;
  waiting: number;
  isPaid: boolean;
};

/** Whether a model was passed over because a budget did not pay for it, and nobody else had a good answer. */
const isPoor = (answer: AnyAnswer) =>
  answer.status !== "done" &&
  answer.status !== "running" &&
  answer.attempts.some(
    (one) => one.status === "too expensive" && one.because !== "most",
  );

/** Everybody who waits for the same answer in this process. The second one joins the first, and the model stops when the last one left. */
export class Crowd {
  #questions = new Map<string, Shared>();

  async join({
    ask,
    budget,
    key,
    name,
    signal,
    text,
  }: {
    ask: (signal: AbortSignal) => Promise<AnyAnswer>;
    budget: Budget | null;
    key: string;
    /** Of the prompt. The key itself may have the question in it, and stays out of errors. */
    name: string;
    signal: AbortSignal | undefined;
    text: string;
  }): Promise<AnyAnswer> {
    const again = () => this.join({ ask, budget, key, name, signal, text });

    if (isOver(signal)) {
      return createStopped();
    }

    const question =
      this.#questions.get(key) ?? this.#open({ ask, budget, key, text });

    if (question.stop.signal.aborted) {
      // The last one just left, and it is not over yet. So this is the first one of the next, whatever came of the old one.
      await hasLeft(question.answer, signal);

      return again();
    }

    if (question.text !== text) {
      throw new MuseError(
        "another input",
        `a \`for\` of "${name}" is asked with another input right now. One \`for\` is one question.`,
      );
    }

    question.waiting += 1;

    const isLeft = await hasLeft(question.answer, signal);

    question.waiting -= 1;

    if (isLeft && question.waiting > 0) {
      return createStopped();
    }

    if (isLeft) {
      question.stop.abort();
    }

    const answer = await question.answer;

    if (question.budget !== budget && isPoor(answer)) {
      return again();
    }

    if (answer.status === "running" || !question.isPaid) {
      question.isPaid = true;

      return answer;
    }

    // One of them has the bill. Whoever adds up the costs of all answers gets what was really paid.
    return { ...answer, cost: createFree(), attempts: [] };
  }

  #open({
    ask,
    budget,
    key,
    text,
  }: {
    ask: (signal: AbortSignal) => Promise<AnyAnswer>;
    budget: Budget | null;
    key: string;
    text: string;
  }) {
    const stop = new AbortController();

    const question: Shared = {
      text,
      budget,
      stop,
      waiting: 0,
      isPaid: false,
      answer: ask(stop.signal).finally(() => {
        this.#questions.delete(key);
      }),
    };

    this.#questions.set(key, question);

    return question;
  }
}
