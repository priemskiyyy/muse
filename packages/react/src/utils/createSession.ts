import type { ClientRun } from "@priemskiyyy/muse/client";

type Run = ClientRun<unknown, unknown, boolean>;

const IDLE: { status: "idle" } = Object.freeze({ status: "idle" });

/** The questions of one place on the screen, one after the other. Whoever subscribes looks at it, and when nobody looks any more, the model stops. */
export const createSession = (start: (input: unknown) => Run) => {
  const listeners = new Set<() => void>();

  let run: Run | null = null;
  let hasLeft = false;
  let turn = 0;

  let forget = () => {};

  const tell = () => {
    listeners.forEach((listener) => listener());
  };

  const show = (next: Run | null) => {
    // The old answer is not heard, whatever it still says.
    forget();
    run?.stop();
    run = next;
    forget = next?.subscribe(tell) ?? (() => {});
    tell();
  };

  return {
    get: () => run?.get() ?? IDLE,
    subscribe: (listener: () => void) => {
      hasLeft = false;
      listeners.add(listener);

      return () => {
        listeners.delete(listener);

        // StrictMode leaves and comes back at once. Only who does not come back has left.
        queueMicrotask(() => {
          if (listeners.size === 0) {
            hasLeft = true;
            run?.stop();
          }
        });
      };
    },
    ask: (input: unknown) => {
      turn += 1;

      const own = turn;

      const begin = () => {
        // A handler that waited for something else, on a page that is gone. Nobody would see the answer, and somebody would pay for it.
        if (!hasLeft && own === turn) {
          show(start(input));
        }
      };

      if (hasLeft) {
        // `Activity` shows the page again, and the effect of a child comes before the one that looks at this place.
        queueMicrotask(begin);
      } else {
        begin();
      }
    },
    stop: () => {
      run?.stop();
    },
    reset: () => {
      turn += 1;
      show(null);
    },
  };
};
