import type { DeepPartial } from "src/types/DeepPartial";

/**
 * An answer that a stranger watches while it grows. **Nobody has checked it yet**, so it is only good for looking at.
 *
 * @example
 * ```ts
 * const print = ({ partial }: PublicWriting<{ title: string }>) => partial?.title ?? "...";
 * ```
 */
export type PublicWriting<Raw> = {
  status: "writing";
  partial: DeepPartial<Raw> | null;
  /** Another attempt began, so what was there before belongs to an answer that was thrown away. */
  isRestarted: boolean;
};
