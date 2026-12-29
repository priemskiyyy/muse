import { onAbort } from "src/utils/internal/onAbort";

/** Waits until something is over, however it ends. `true` when whoever waits has left before that. */
export const hasLeft = (
  waiting: Promise<unknown>,
  signal: AbortSignal | undefined,
) =>
  new Promise<boolean>((resolve) => {
    const stay = () => {
      forget();
      resolve(false);
    };

    const forget = onAbort(signal, () => resolve(true));

    waiting.then(stay, stay);
  });
