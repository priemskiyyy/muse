import type { DeepPartial } from "src/types/DeepPartial";

/**
 * An answer that is still being written. **Nobody has checked it yet**, so it is only good for looking at.
 *
 * `isRestarted` says that another attempt began, so what was there before belongs to an answer that was thrown away.
 *
 * @example
 * ```ts
 * const print = ({ partial }: Writing<{ title: string }>) => partial?.title ?? "...";
 * ```
 */
export type Writing<Raw> = {
  status: "writing";
  partial: DeepPartial<Raw> | null;
  model: string;
  isRestarted: boolean;
};
