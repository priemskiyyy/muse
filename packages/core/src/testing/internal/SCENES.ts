import { FAILURES } from "src/mock/internal/FAILURES";
import type { Failure } from "src/types/Failure";

/** What `attack` plays. `fails` gives what a model does wrong, or `null` when this one is good. */
type Scene = {
  name: string;
  fails: (model: { isFirst: boolean }) => Failure | null;
};

/** First with nothing wrong, because a function that fails there says nothing about the others. */
export const SCENES: Scene[] = [
  { name: "nothing goes wrong", fails: () => null },
  ...FAILURES.map((how): Scene => ({
    name: `the first model: ${how}`,
    fails: ({ isFirst }) => {
      if (isFirst) {
        return how;
      }

      return null;
    },
  })),
  ...FAILURES.map((how): Scene => ({
    name: `every model: ${how}`,
    fails: () => how,
  })),
];
