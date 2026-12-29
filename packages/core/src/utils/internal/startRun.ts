import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Shown } from "src/types/internal/Shown";
import { onAbort } from "src/utils/internal/onAbort";
import { Value } from "src/utils/internal/Value";

/** An answer that somebody watches while it grows. */
export const startRun = ({
  ask,
  model,
  signal,
}: {
  ask: (one: {
    signal: AbortSignal;
    show: (shown: Shown) => void;
  }) => Promise<AnyAnswer>;
  model: string;
  signal: AbortSignal | undefined;
}) => {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const forget = onAbort(signal, stop);

  const value = new Value<AnyAnswer | ({ status: "writing" } & Shown)>({
    status: "writing",
    partial: null,
    model,
    isRestarted: false,
  });

  const finish = async () => {
    try {
      const answer = await ask({
        signal: controller.signal,
        show: (shown) => value.set({ status: "writing", ...shown }),
      });

      value.set(answer);

      return answer;
    } finally {
      forget();
    }
  };

  return {
    get: value.get,
    subscribe: value.subscribe,
    stop,
    answer: finish(),
  };
};
