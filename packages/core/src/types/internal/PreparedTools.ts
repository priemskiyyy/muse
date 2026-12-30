import type { PreparedTool } from "src/types/internal/PreparedTool";
import type { Toolbox } from "src/types/Toolbox";

/** All tools of a prompt, and what each model hears of them. */
export type PreparedTools = {
  all: Map<string, PreparedTool>;
  list: Toolbox["list"];
  /** How many calls one attempt may make. */
  calls: number;
  /** Whether an answer counts only when one of them has run. */
  mustLookUp: boolean;
};
