/**
 * An input that JSON can carry to a server. A date would arrive there as text, and the schema of the prompt would refuse it every time, so the types refuse it before.
 *
 * @example
 * ```ts
 * // `z.object({ day: z.iso.date() })`, and not `z.object({ day: z.date() })`
 * const input: Sent<{ day: string }> = { day: "2026-12-28" };
 * ```
 */
export type Sent<Value> = Value extends
  string | number | boolean | null | undefined
  ? Value
  : Value extends
        | bigint
        | symbol
        | Map<unknown, unknown>
        | Set<unknown>
        | { toJSON: () => unknown }
        | ((...rest: never[]) => unknown)
    ? "JSON cannot carry this value. Give the prompt an input that it can, such as z.iso.datetime() and not z.date()"
    : Value extends object
      ? { [Key in keyof Value]: Sent<Value[Key]> }
      : Value;
