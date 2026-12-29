/**
 * The same value after it went through JSON, which writes a date as text. It has no word for a `bigint`, so there is none, and a `Map` or a `Set` arrives empty.
 *
 * @example
 * ```ts
 * const at: Written<Date> = "2026-12-28T09:00:00.000Z";
 * ```
 */
export type Written<Value> = Value extends { toJSON: () => infer Json }
  ? Written<Json>
  : Value extends string | number | boolean | null | undefined
    ? Value
    : Value extends bigint
      ? never
      : Value extends Map<unknown, unknown> | Set<unknown>
        ? { [key: string]: never }
        : Value extends object
          ? { [Key in keyof Value]: Written<Value[Key]> }
          : Value;
