import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Prepared } from "src/types/internal/Prepared";
import type { Settled } from "src/types/internal/Settled";
import type { Keeping } from "src/types/Keeping";
import type { Running } from "src/types/Running";
import type { Taken } from "src/types/Taken";
import { checkAnswer } from "src/utils/internal/checkAnswer";
import { createFree } from "src/utils/internal/createFree";
import { createStopped } from "src/utils/internal/createStopped";
import { hasLeft } from "src/utils/internal/hasLeft";
import { isDone } from "src/utils/internal/isDone";
import { isOver } from "src/utils/internal/isOver";
import type { Lease } from "src/utils/internal/Lease";
import { MuseError } from "src/utils/MuseError";

type Kept = Extract<Taken, { status: "kept" }>;

/** Asks a question that has a `for`: looks into the store first, and keeps a good answer there. */
export const askKept = async ({
  ask,
  input,
  lease,
  prepared,
  signal,
}: {
  ask: (claim: () => Promise<Running | null>) => Promise<Settled>;
  input: unknown;
  lease: Lease;
  prepared: Prepared;
  signal: AbortSignal | undefined;
}): Promise<{ answer: AnyAnswer; store: Keeping | null }> => {
  const giveBack = () => isDone(lease.drop());

  let isLate = false;

  /** A store may be slow, and whoever leaves does not wait for it. */
  const wait = async <Value>(
    use: () => Promise<Value>,
  ): Promise<{ value: Value } | null> => {
    if (isOver(signal)) {
      return null;
    }

    const using = use();

    if (await hasLeft(using, signal)) {
      isLate = true;
      // It may still give us the question, and nobody wants that any more.
      using.then(giveBack, giveBack);

      return null;
    }

    return { value: await using };
  };

  const letGo = async () => {
    if (!isLate) {
      await giveBack();
    }
  };

  const askOnce = async (): Promise<{
    answer: AnyAnswer;
    store: Keeping;
  }> => {
    try {
      const { answer, raw } = await ask(async () => {
        const claimed = await wait(lease.claim);

        return claimed?.value ?? null;
      });

      if (raw === null) {
        await letGo();

        return { answer, store: "let go" };
      }

      // What the model said, and not what the schema made of it, or a transform would run twice.
      const isKept = await isDone(
        lease.keep({ value: raw.value, model: answer.model }),
      );

      return { answer, store: isKept ? "kept" : "broken" };
    } catch (error) {
      await letGo();

      throw error;
    }
  };

  const readKept = async ({
    model,
    value,
  }: Kept): Promise<AnyAnswer | null> => {
    const { data, issues } = await checkAnswer(prepared, { input, raw: value });

    if (issues !== undefined) {
      return null;
    }

    return {
      status: "done",
      data,
      model,
      cost: createFree(),
      attempts: [],
    };
  };

  const open = async (isAgain: boolean): ReturnType<typeof askKept> => {
    const answered = await wait(async () => lease.take()).catch(
      async (error: unknown) => {
        // The answer of the store may be what got lost, and then this one has it and does not know.
        await letGo();

        throw error;
      },
    );

    if (answered === null) {
      return { answer: createStopped(), store: null };
    }

    const { value: taken } = answered;

    if (taken.status === "another input") {
      throw new MuseError(
        "another input",
        `a \`for\` of "${prepared.name}" was kept for another input. One \`for\` is one question.`,
      );
    }

    if (taken.status === "running") {
      return { answer: taken, store: null };
    }

    if (taken.status === "mine") {
      return askOnce();
    }

    const answer = await readKept(taken);

    if (answer !== null) {
      return { answer, store: "found" };
    }

    if (isAgain) {
      // A server with an older schema keeps its answers there, too. Whoever is newer pays, and leaves the place to it.
      const { answer: own } = await ask(async () => null);

      return { answer: own, store: null };
    }

    // The schema or a check is newer than the answer. Only this one goes, and not what somebody else has kept meanwhile.
    await wait(() => lease.drop(taken.lease));

    return open(true);
  };

  return open(false);
};
