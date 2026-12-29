import type { Embedder } from "src/types/Embedder";
import type { Model } from "src/types/Model";

export const isEmbedder = (model: Model | Embedder): model is Embedder =>
  "embed" in model;
