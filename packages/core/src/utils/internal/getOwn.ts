import { MuseError } from "src/utils/MuseError";

/** What stands under the name of a prompt. An object also has a `constructor`, and that is not one of ours. */
export const getOwn = <Value>(all: { [name: string]: Value }, name: string) => {
  const value = new Map(Object.entries(all)).get(name);

  if (value === undefined) {
    throw new MuseError("bad prompt", `There is no prompt "${name}".`);
  }

  return value;
};
