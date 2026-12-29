import { CommandError } from "src/utils/internal/CommandError";
import { listNames } from "src/utils/internal/listNames";

/** What stands under a name. `what` is for the message, as in `there is no prompt "fcat"`. */
export const pick = <Value>(
  all: { [name: string]: Value },
  name: string,
  what: string,
) => {
  const found = new Map(Object.entries(all)).get(name);

  if (found === undefined) {
    throw new CommandError(
      `there is no ${what} "${name}". There is ${listNames(Object.keys(all))}.`,
    );
  }

  return found;
};
