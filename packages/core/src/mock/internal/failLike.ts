import { callLike } from "src/mock/internal/callLike";
import { createTrouble } from "src/mock/internal/createTrouble";
import type { Cost } from "src/types/Cost";
import type { Failure } from "src/types/Failure";
import type { Said } from "src/types/Said";

/** Fits no schema that somebody would write. An object would fit one whose fields may all be missing. */
const WRONG = "It is wrong";

/** Does wrong what a model does wrong. Another way to fail does not compile before it is in here. */
export const failLike = (how: Failure, cost: Cost): Said | Promise<Said> => {
  const ways: { [How in Failure]: () => Said | Promise<Said> } = {
    invalid: () => ({ status: "said", value: WRONG, cost }),
    garbled: () => ({ status: "garbled", cost }),
    refused: () => ({ status: "refused", cost }),
    "cut off": () => ({ status: "cut off", cost }),
    ...createTrouble,
    "wrong tool": () =>
      callLike({ name: "a tool that is not there", input: {} }, cost),
    silent: () => new Promise<Said>(() => {}),
    throws: () => {
      throw new Error("an adapter with a mistake");
    },
    "dearer than it said": () => ({
      status: "said",
      value: WRONG,
      cost: { usd: 1_000, tokens: cost.tokens },
    }),
  };

  return ways[how]();
};
