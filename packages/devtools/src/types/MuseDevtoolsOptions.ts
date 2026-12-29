import type { Watched } from "src/types/internal/Watched";

/**
 * Where the questions come from: a `Muse` in this page, or the address where your server has `watch`.
 *
 * @example
 * ```ts
 * const near: MuseDevtoolsOptions = { muse };
 * const far: MuseDevtoolsOptions = { url: "/muse-devtools" };
 * ```
 */
export type MuseDevtoolsOptions =
  { muse: Watched; url?: undefined } | { url: string; muse?: undefined };
