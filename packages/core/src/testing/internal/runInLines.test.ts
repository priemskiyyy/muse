import { createGate } from "src/laws/createGate.fixture";
import { runInLines } from "src/testing/internal/runInLines";
import { expect, test, vi } from "vitest";

test("the first item stays first, also when it is done last", async () => {
  const gate = createGate();
  const done: string[] = [];

  const results = await runInLines(["slow", "quick"], 2, async (item) => {
    if (item === "slow") {
      await gate.opened;
    }

    done.push(item);
    gate.open();

    return item;
  });

  expect(done).toEqual(["quick", "slow"]);
  expect(results).toEqual(["slow", "quick"]);
});

test("one line does one thing at a time", async () => {
  let running = 0;

  const most = await runInLines([1, 2, 3], 1, async () => {
    running += 1;

    const now = running;

    await Promise.resolve();
    running -= 1;

    return now;
  });

  expect(most).toEqual([1, 1, 1]);
  expect(await runInLines([], 5, async () => 1)).toEqual([]);
});

test("when one goes wrong, nothing new begins, and what runs already is waited for", async () => {
  const gate = createGate();
  const done: number[] = [];

  const work = runInLines([1, 2, 3, 4], 2, async (item) => {
    if (item === 1) {
      throw new Error("no such file");
    }

    await gate.opened;
    done.push(item);
  });

  const heard = vi.fn<() => void>();

  work.catch(heard);
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(heard).not.toHaveBeenCalled();

  gate.open();
  await expect(work).rejects.toThrow("no such file");
  expect(done).toEqual([2]);
});
