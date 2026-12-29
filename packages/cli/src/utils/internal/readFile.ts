import { CommandError } from "src/utils/internal/CommandError";
import { toMessage } from "src/utils/internal/toMessage";
import type { Files } from "src/types/internal/Files";

/** Reads a file that a command has written, and says its name when somebody has changed it by hand. */
export const readFile = <Value>(
  files: Files,
  name: string,
  parse: (value: unknown) => Value,
) => {
  try {
    return parse(files.read(name));
  } catch (error) {
    throw new CommandError(`${name} cannot be read: ${toMessage(error)}`, {
      cause: error,
    });
  }
};
