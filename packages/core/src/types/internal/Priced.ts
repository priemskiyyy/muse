import type { PreparedTools } from "src/types/internal/PreparedTools";
import type { JsonSchema } from "src/types/JsonSchema";
import type { PlainPart } from "src/types/PlainPart";
import type { Price } from "src/types/Price";

/** Everything that decides what a question may cost. */
export type Priced = {
  price: Price | null;
  say: PlainPart[];
  json: JsonSchema;
  maxTokens: number;
  tools: PreparedTools | null;
};
