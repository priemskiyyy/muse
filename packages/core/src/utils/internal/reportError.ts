/** Hands an error to the application as an uncaught one, without stopping what runs now. */
export const reportError = (error: unknown) => {
  queueMicrotask(() => {
    throw error;
  });
};
