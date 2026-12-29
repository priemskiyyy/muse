import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { PublicEvent } from "src/types/internal/PublicEvent";
import type { Shown } from "src/types/internal/Shown";
import type { ObservableValue } from "src/types/ObservableValue";
import { createPatch } from "src/utils/internal/createPatch";
import { toPublic } from "src/utils/internal/toPublic";

type State = AnyAnswer | ({ status: "writing" } & Shown);

type Watched = ObservableValue<State> & {
  stop: () => void;
  answer: Promise<AnyAnswer>;
};

/** Some proxies close a line that is silent for half a minute, and a model may think for longer than that. */
const BEAT = 15_000;

const waitForChange = ({ subscribe }: Watched) =>
  new Promise<void>((resolve) => {
    const forget = subscribe(() => {
      forget();
      resolve();
    });
  });

/**
 * A run as events for a stranger. It only writes when somebody reads: whoever is slow gets fewer and bigger pieces, and never a queue of old ones. When they leave, the model stops.
 */
export const writeEvents = (run: Watched) => {
  const encoder = new TextEncoder();

  let last: State | null = null;
  let text = "";

  const toEvent = (state: State): PublicEvent => {
    if (state.status !== "writing") {
      return toPublic(state);
    }

    const { isRestarted, partial } = state;
    const next = JSON.stringify(partial ?? null);
    const patch = createPatch(text, next);

    text = next;

    return { status: "writing", isRestarted, ...patch };
  };

  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    start: (controller) => {
      const beat = setInterval(() => {
        // Only when the last one was read.
        if (controller.desiredSize === 1) {
          controller.enqueue(encoder.encode(": still here\n\n"));
        }
      }, BEAT);

      const end = () => {
        clearInterval(beat);
      };

      // Only what the app throws gets here: its prompt, a check, a tool or a budget. The line breaks then, and the server logs why.
      run.answer.then(end, (error: unknown) => {
        end();
        controller.error(error);
      });
    },
    pull: async (controller) => {
      if (run.get() === last) {
        await waitForChange(run);
      }

      const state = run.get();

      last = state;
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(toEvent(state))}\n\n`),
      );

      if (state.status !== "writing") {
        controller.close();
      }
    },
    cancel: () => {
      run.stop();
    },
  });
};
