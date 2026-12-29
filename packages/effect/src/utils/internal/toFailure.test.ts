import { Effect, Exit } from "effect";
import { toFailure } from "src/utils/internal/toFailure";
import { expect, test } from "vitest";

test("an answer to somebody who has left interrupts, and fails with nothing", async () => {
  const exit = await Effect.runPromiseExit(toFailure({ status: "stopped" }));

  expect(Exit.hasInterrupts(exit)).toBe(true);
});
