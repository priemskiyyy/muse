/** A database that says nothing for so long says nothing any more. */
const PATIENCE = 5_000;

/** Whether something was written. The model has answered by then, and nothing that goes wrong here may take away what somebody has paid for. */
export const isDone = (writing: Promise<unknown>) =>
  new Promise<boolean>((resolve) => {
    const end = (is: boolean) => {
      clearTimeout(timer);
      resolve(is);
    };

    const timer = setTimeout(() => resolve(false), PATIENCE);

    writing.then(
      () => end(true),
      () => end(false),
    );
  });
