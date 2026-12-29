import type { Toolbox } from "@priemskiyyy/muse";
import { jsonSchema, tool } from "ai";
import type { ToolSet } from "ai";

/** Tools without a function, so that the AI SDK gives the calls to Muse, and asks nobody again by itself. */
export const toTools = (box: Toolbox | undefined) => {
  if (box === undefined) {
    return {};
  }

  const tools: ToolSet = {};

  for (const { about, json, name } of box.list) {
    tools[name] = tool({ description: about, inputSchema: jsonSchema(json) });
  }

  const toolChoice: "auto" | "none" = box.isOpen ? "auto" : "none";

  return { tools, toolChoice };
};
