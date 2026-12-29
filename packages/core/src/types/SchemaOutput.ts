import type { StandardSchema } from "src/types/StandardSchema";

/**
 * What a schema gives back, after its defaults and transforms.
 *
 * @example
 * ```ts
 * const fact: SchemaOutput<typeof Fact> = { title: "Moon", text: "It drifts away." };
 * ```
 */
export type SchemaOutput<Schema extends StandardSchema> = NonNullable<
  Schema["~standard"]["types"]
>["output"];
