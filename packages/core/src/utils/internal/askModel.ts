import type { Cost } from "src/types/Cost";
import type { Heard } from "src/types/internal/Heard";
import type { Question } from "src/types/Question";
import { onAbort } from "src/utils/internal/onAbort";
import { SOON } from "src/utils/internal/SOON";

const UNKNOWN: Cost = { usd: null, tokens: null };

/**
 * Never waits longer for a model than it may. An adapter that does not listen to its signal does not hold us, and one that throws has broken. Whoever calls this has looked at the signal just before.
 */
export const askModel = ({
  ask,
  partial,
  timeout,
  signal,
}: {
  ask: (line: Pick<Question, "partial" | "signal">) => Promise<Heard>;
  partial: Question["partial"];
  timeout: number;
  signal: AbortSignal | undefined;
}) =>
  new Promise<Heard>((resolve) => {
    const controller = new AbortController();

    let isOpen = true;

    const end = (heard: Heard) => {
      isOpen = false;
      clearTimeout(timer);
      forget();
      resolve(heard);
    };

    const giveUp = (heard: Heard) => {
      end(heard);
      controller.abort();
    };

    const timer = setTimeout(() => {
      giveUp({
        status: "unavailable",
        because: "too slow",
        again: { in: SOON },
        cost: UNKNOWN,
      });
    }, timeout);

    const forget = onAbort(signal, () => {
      giveUp({ status: "stopped", cost: UNKNOWN });
    });

    const show = (value: unknown) => {
      if (isOpen) {
        partial?.(value);
      }
    };

    ask({
      signal: controller.signal,
      ...(partial === undefined ? {} : { partial: show }),
    }).then(
      (heard) => {
        // One tool threw, and the others of that round may still run.
        if (heard.status === "failed") {
          giveUp(heard);
        } else {
          end(heard);
        }
      },
      (error: unknown) => {
        end({
          status: "unavailable",
          because: "broken",
          again: { in: SOON },
          // Its message may have the question in it, and its name has not.
          ...(error instanceof Error ? { code: error.name } : {}),
          cost: UNKNOWN,
        });
      },
    );
  });
