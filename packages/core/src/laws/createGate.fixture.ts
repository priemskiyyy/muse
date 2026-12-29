/** A promise that waits until the test opens it. */
export const createGate = () => {
  const waiting: (() => void)[] = [];

  const opened = new Promise<void>((resolve) => {
    waiting.push(resolve);
  });

  return {
    opened,
    open: () => {
      waiting.forEach((resolve) => resolve());
    },
  };
};
