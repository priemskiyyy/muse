import type { Model } from "src/types/Model";
import { isAmount } from "src/utils/internal/isAmount";
import { MuseError } from "src/utils/MuseError";

export const verifyPrice = (name: string, { price }: Model) => {
  if (price === null) {
    return;
  }

  // The defaults are for what may be missing. The others have to be there, also when the price came from a file.
  const { in: read, out, image = 0, cache = { read: 0, write: 0 } } = price;

  const parts = {
    in: read,
    out,
    image,
    "cache.read": cache.read,
    "cache.write": cache.write,
  };

  for (const [part, usd] of Object.entries(parts)) {
    if (!isAmount(usd)) {
      throw new MuseError(
        "bad model",
        `the price of "${name}" has \`${part}: ${usd}\`. Write dollars for a million tokens, or \`null\` when nobody knows.`,
      );
    }
  }
};
