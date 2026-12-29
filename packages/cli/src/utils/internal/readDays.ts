import { CommandError } from "src/utils/internal/CommandError";

/** `7d` is seven days, and today is one of them. */
export const readDays = (word: string) => {
  const [, days] = /^([1-9]\d{0,3})d$/.exec(word) ?? [];

  if (days === undefined) {
    throw new CommandError(`"${word}" is no number of days. Write it like 7d.`);
  }

  return Number.parseInt(days, 10);
};
