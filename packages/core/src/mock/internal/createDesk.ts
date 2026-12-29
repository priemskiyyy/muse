import type { PublicShown } from "src/types/internal/PublicShown";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import type { PublicAct } from "src/types/internal/PublicAct";
import { onAbort } from "src/utils/internal/onAbort";

type Open = {
  show: (shown: PublicShown) => void;
  signal: AbortSignal;
};

/** Brings together what a test says and who asks, whichever of them comes first. */
export const createDesk = () => {
  const acts: PublicAct[] = [];
  const open = new Map<Open, (answer: AnyPublicAnswer) => void>();

  const play = () => {
    const [first] = open;
    const act = first && acts.shift();

    if (first === undefined || act === undefined) {
      return;
    }

    const [question, end] = first;

    if (act.answer === undefined) {
      question.show(act.shown);
    } else {
      open.delete(question);
      end(act.answer);
    }

    play();
  };

  return {
    act: (act: PublicAct) => {
      acts.push(act);
      play();
    },
    /** Waits for its answer. Whoever leaves makes room for the next one. */
    ask: (question: Open) =>
      new Promise<AnyPublicAnswer>((end) => {
        open.set(question, end);
        onAbort(question.signal, () => open.delete(question));
        play();
      }),
  };
};
