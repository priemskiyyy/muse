import type { RunnerTest } from "src/types/RunnerTest";

/** Runs a suite without a test runner, and gives the names of the laws that do not hold. */
export const findBrokenLaws = async (register: (test: RunnerTest) => void) => {
  const laws: { name: string; run: () => Promise<void> }[] = [];

  register((name, run) => laws.push({ name, run }));

  const broken = await Promise.all(
    laws.map(async ({ name, run }) => {
      try {
        await run();

        return [];
      } catch {
        return [name];
      }
    }),
  );

  return broken.flat();
};
