import type { JsonSchema as Json } from "@priemskiyyy/muse";
import { JsonSchema, Schema, SchemaAST, SchemaRepresentation } from "effect";

const isObject = (
  schema: Schema.Top,
): schema is Schema.Codec<unknown, { [field: string]: unknown }> =>
  SchemaAST.isObjects(schema.ast);

/** What the answer has to look like, as a schema of Effect. Muse checks the answer itself, so a pattern that Effect would not run is left out. */
export const toSchema = (json: Json) => {
  const schema = SchemaRepresentation.fromJsonSchemaDocument(
    JsonSchema.fromSchemaDraft07(json),
    { patterns: "ignore" },
  );

  if (!isObject(schema)) {
    throw new TypeError("The answer of a prompt is always an object.");
  }

  return schema;
};
