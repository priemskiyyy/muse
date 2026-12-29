import type { JsonSchema } from "src/types/JsonSchema";

/** The schemas that Muse has put an object around. A model for tests reads here whether it has to do the same with its answer. */
export const WRAPPED = new WeakSet<JsonSchema>();
