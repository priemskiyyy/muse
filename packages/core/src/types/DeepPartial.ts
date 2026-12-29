/**
 * What is written so far. Everything may still be missing, and a word may end in the middle, so `"keep" | "drop"` is any text until it is done.
 *
 * @example
 * ```ts
 * const growing: DeepPartial<{ title: string; tags: string[] }> = { title: "The mo" };
 * ```
 */
export type DeepPartial<Value> = Value extends string
  ? string
  : Value extends number
    ? number
    : Value extends (infer Item)[]
      ? DeepPartial<Item>[]
      : Value extends object
        ? { [Key in keyof Value]?: DeepPartial<Value[Key]> }
        : Value;
