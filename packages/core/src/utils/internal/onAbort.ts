/**
 * Listens to a signal until somebody calls what this gives back. A signal that is over already is heard at once.
 *
 * `AbortSignal.any` and a `signal` of `addEventListener` would do that, too, and React Native has neither.
 */
export const onAbort = (signal: AbortSignal | undefined, leave: () => void) => {
  if (signal === undefined) {
    return () => {};
  }

  if (signal.aborted) {
    leave();

    return () => {};
  }

  signal.addEventListener("abort", leave, { once: true });

  return () => signal.removeEventListener("abort", leave);
};
