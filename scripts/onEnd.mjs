/** Calls `clean` once, also when somebody stops Vitest in the middle. Such a run does not come to its teardown, and what it started would stay. */
export const onEnd = (clean) => {
  let isOver = false;

  const end = () => {
    if (!isOver) {
      isOver = true;
      clean();
    }
  };

  process.once("exit", end);

  for (const signal of ["SIGTERM", "SIGHUP"]) {
    process.once(signal, () => {
      end();
      process.kill(process.pid, signal);
    });
  }

  return end;
};
