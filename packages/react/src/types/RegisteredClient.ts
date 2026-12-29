import type { Unregistered } from "src/types/internal/Unregistered";
import type { Register } from "src/types/Register";

/**
 * The client that the app has registered. Without one it is a text that says how to do that.
 *
 * @example
 * ```ts
 * type Open = keyof RegisteredClient["ask"];
 * ```
 */
export type RegisteredClient = Register extends { muse: infer Muse }
  ? Muse
  : Unregistered;
