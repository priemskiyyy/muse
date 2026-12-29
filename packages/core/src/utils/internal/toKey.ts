import { toPrint } from "src/utils/internal/toPrint";

/** An index of a database takes no more than this from everybody. */
const LONGEST = 200;

/** The name under which a store keeps an answer. You can read it there, unless a database would refuse it: when it is as long as a letter, or has a zero in it. */
export const toKey = async (key: string) => {
  if (key.length <= LONGEST && !key.includes("\0")) {
    return key;
  }

  return toPrint(key);
};
