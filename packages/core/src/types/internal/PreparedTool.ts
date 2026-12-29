import type { Shape } from "src/types/internal/Shape";
import type { AnyTool } from "src/types/AnyTool";

/** A tool that was read once and can be run. */
export type PreparedTool = {
  name: string;
  tool: AnyTool;
  shape: Shape;
  bytes: number;
};
