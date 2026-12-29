/**
 * Tells the hooks which client the app has. Extend it once, next to the client.
 *
 * @example
 * ```ts
 * declare module "@priemskiyyy/muse-react" {
 *   interface Register {
 *     muse: typeof muse;
 *   }
 * }
 * ```
 */
export interface Register {}
