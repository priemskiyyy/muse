import type { JsonSchema } from "src/types/JsonSchema";
import type { StandardSchema } from "src/types/StandardSchema";

/**
 * A schema that can also describe itself to a model, as [Standard JSON Schema](https://standardschema.dev/json-schema). Zod does since 4.2.
 *
 * @example
 * ```ts
 * const fact: DescribedSchema<{ title: string }> = z.object({ title: z.string() });
 * ```
 */
export type DescribedSchema<Input = unknown, Output = Input> = StandardSchema<
  Input,
  Output
> & {
  "~standard": {
    jsonSchema: { input: (options: { target: "draft-07" }) => JsonSchema };
  };
};
