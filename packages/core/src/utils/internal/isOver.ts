/** Whether whoever asked has left. TypeScript believes that `aborted` stays what it was a line ago, and a function makes it look again. */
export const isOver = (signal: AbortSignal | undefined) =>
  signal?.aborted === true;
