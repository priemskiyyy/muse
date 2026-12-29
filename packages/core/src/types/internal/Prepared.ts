import type { AnyPrompt } from "src/types/AnyPrompt";
import type { Fallible } from "src/types/Fallible";
import type { Named } from "src/types/internal/Named";
import type { PreparedTools } from "src/types/internal/PreparedTools";
import type { Shape } from "src/types/internal/Shape";

/** A prompt that was read once and can be asked. Durations are in milliseconds and money in millionths of a dollar. */
export type Prepared = {
  name: string;
  prompt: AnyPrompt;
  models: [Named, ...Named[]];
  shape: Shape;
  tools: PreparedTools | null;
  most: number | null;
  timeout: number;
  repair: number;
  next: Fallible[];
};
