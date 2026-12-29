const SECOND = 1_000;

/** `812 ms` and `1.2 s`. */
export const formatTime = (milliseconds: number) => {
  if (milliseconds < SECOND) {
    return `${Math.round(milliseconds)} ms`;
  }

  return `${(milliseconds / SECOND).toFixed(1)} s`;
};
