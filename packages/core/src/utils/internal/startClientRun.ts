import type { PublicShown } from "src/types/internal/PublicShown";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import type { PublicStopped } from "src/types/PublicStopped";
import { createWatch } from "src/utils/internal/createWatch";
import { LOST } from "src/utils/internal/LOST";
import { onAbort } from "src/utils/internal/onAbort";
import { Value } from "src/utils/internal/Value";

const STOPPED: PublicStopped = { status: "stopped" };

/** An answer that somebody watches from far away. Whatever comes after the end, or after a stop, is not heard. */
export const startClientRun = ({
  receive,
  signal,
}: {
  receive: (one: {
    signal: AbortSignal;
    show: (shown: PublicShown) => void;
    /** For every sign of life on a line that is open. From the first one on, silence is the end. */
    hear: () => void;
  }) => Promise<AnyPublicAnswer>;
  signal: AbortSignal | undefined;
}) => {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const forget = onAbort(signal, stop);

  const value = new Value<
    AnyPublicAnswer | ({ status: "writing" } & PublicShown)
  >({
    status: "writing",
    partial: null,
    isRestarted: false,
  });

  const answer = new Promise<AnyPublicAnswer>((resolve) => {
    let isOpen = true;

    const watch = createWatch(() => {
      end(LOST);
      // The line is still open, and a server that comes back would write on.
      stop();
    });

    const end = (last: AnyPublicAnswer) => {
      if (!isOpen) {
        return;
      }

      isOpen = false;
      forget();
      watch.end();
      value.set(last);
      resolve(last);
    };

    const show = (shown: PublicShown) => {
      if (isOpen) {
        value.set({ status: "writing", ...shown });
      }
    };

    const hear = () => {
      if (isOpen) {
        watch.hear();
      }
    };

    onAbort(controller.signal, () => end(STOPPED));

    // Whoever has stopped already asks nobody.
    if (isOpen) {
      receive({ signal: controller.signal, show, hear }).then(end, () =>
        end(LOST),
      );
    }
  });

  return {
    get: value.get,
    subscribe: value.subscribe,
    stop,
    answer,
  };
};
