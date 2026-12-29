/**
 * How long, as a number and a unit. It is plain text, so the one of Dial or Noon fits, too.
 *
 * @example
 * ```ts
 * const timeout: Duration = "60s";
 * ```
 */
export type Duration = `${number}${"ms" | "s" | "m" | "h" | "d"}`;
