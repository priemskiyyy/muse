import { getOwn } from "src/utils/internal/getOwn";
import { expect, test } from "vitest";

test("only what somebody has put there is there", () => {
  expect(getOwn({ fact: 1 }, "fact")).toBe(1);

  expect(() => getOwn({ fact: 1 }, "constructor")).toThrow(
    'There is no prompt "constructor".',
  );
});
