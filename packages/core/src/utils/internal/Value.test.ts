import { Value } from "src/utils/internal/Value";
import { expect, test, vi } from "vitest";

test("one function may listen twice, and leaves once at a time", () => {
  const value = new Value(1);
  const heard = vi.fn();
  const forget = value.subscribe(heard);

  value.subscribe(heard);
  value.set(2);

  expect(heard).toHaveBeenCalledTimes(2);

  forget();
  forget();
  value.set(3);

  expect(heard).toHaveBeenCalledTimes(3);
  expect(value.get()).toBe(3);
});

test("a listener that throws does not stop the others, and its error is not lost", () => {
  const later: (() => void)[] = [];

  vi.stubGlobal("queueMicrotask", (run: () => void) => later.push(run));

  const value = new Value(1);
  const heard = vi.fn();

  value.subscribe(() => {
    throw new Error("a screen with a mistake");
  });
  value.subscribe(heard);
  value.set(2);
  vi.unstubAllGlobals();

  expect(heard).toHaveBeenCalledTimes(1);
  expect(later).toHaveLength(1);
  expect(later[0]).toThrow("a screen with a mistake");
});
