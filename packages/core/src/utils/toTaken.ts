import type { StoreRow } from "src/types/StoreRow";
import type { Taken } from "src/types/Taken";

/**
 * What a row says to whoever wants to ask, for a store of your own. `null` means that this one may take it: the lease is over, or it is their own and they want more time.
 *
 * @example
 * ```ts
 * const taken = toTaken({ input, lease, left, kept }, ask);
 * ```
 */
export const toTaken = (
  { input, kept, lease, left }: StoreRow,
  ask: { input: string; lease: string },
  now = Date.now(),
): Taken | null => {
  if (kept === null && left <= 0) {
    return null;
  }

  if (input !== ask.input) {
    return { status: "another input" };
  }

  if (kept !== null) {
    const value: unknown = JSON.parse(kept.json);

    return { status: "kept", value, model: kept.model, lease };
  }

  if (lease === ask.lease) {
    return null;
  }

  // The clock of a store may be another one than ours. So it says how long, and not until when.
  return { status: "running", until: new Date(now + left) };
};
