import type { Watched } from "src/types/internal/Watched";

/**
 * What the server shows, and to whom.
 *
 * @example
 * ```ts
 * const options: WatchOptions = { muse, allow: () => process.env.NODE_ENV === "development" };
 * ```
 */
export type WatchOptions = {
  muse: Watched;
  /** Whoever gets a `true` sees your models and your prices. There is no default, because Muse does not know who asks. It is asked again every 15 seconds while the panel is open. */
  allow: (request: Request) => boolean | Promise<boolean>;
};
