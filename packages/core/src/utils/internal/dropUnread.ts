import type { AnyPrompt } from "src/types/AnyPrompt";
import { isFields } from "src/utils/internal/isFields";
import { toCanonical } from "src/utils/internal/toCanonical";

/** What was sent, with only the fields that are still there after the schema has read it. */
const keepRead = (given: unknown, read: unknown): unknown => {
  if (Array.isArray(given) && Array.isArray(read)) {
    const own: unknown[] = read;

    return given.map((one: unknown, index) => keepRead(one, own[index]));
  }

  if (!isFields(given) || !isFields(read)) {
    return given;
  }

  const kept = Object.keys(given).filter((key) => Object.hasOwn(read, key));

  return Object.fromEntries(
    kept.map((key) => [key, keepRead(given[key], read[key])]),
  );
};

const isSame = (one: unknown, other: unknown) => {
  try {
    return toCanonical(one) === toCanonical(other);
  } catch {
    // A map, for instance. Nobody can say what is in it.
    return false;
  }
};

/**
 * What a stranger sent, without the fields that the schema passes over. With `for`, an input is compared with the last one, and whoever adds a field of their own would make it another input for everybody.
 *
 * A schema may also give a field another name, and then it is not there any more either. So the schema has to say the same without it.
 */
export const dropUnread = async (
  schema: AnyPrompt["input"],
  { given, read }: { given: unknown; read: unknown },
) => {
  const kept = keepRead(given, read);

  if (isSame(kept, given)) {
    return given;
  }

  const again = await schema["~standard"].validate(kept);

  if (again.issues === undefined && isSame(again.value, read)) {
    return kept;
  }

  return given;
};
