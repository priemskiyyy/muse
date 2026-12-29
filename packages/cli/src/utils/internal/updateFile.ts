import type { Files } from "src/types/internal/Files";
import { CommandError } from "src/utils/internal/CommandError";
import { toMessage } from "src/utils/internal/toMessage";

/** Changes a file, and says its name when nobody can write there. */
export const updateFile = <Value>(
  files: Files,
  name: string,
  change: (now: unknown) => Value,
) => {
  try {
    return files.update(name, change);
  } catch (error) {
    throw new CommandError(`${name} cannot be written: ${toMessage(error)}`, {
      cause: error,
    });
  }
};
