import type { Toolbox } from "@priemskiyyy/muse";
import { jsonSchema, tool } from "ai";
import type { ToolSet } from "ai";

const CHOICES: { [Look in Toolbox["look"]]: "auto" | "required" | "none" } = {
  may: "auto",
  must: "required",
  done: "none",
};

/** Tools without a function, so that the AI SDK gives the calls to Muse, and asks nobody again by itself. */
export const toTools = (box: Toolbox | undefined) => {
  if (box === undefined) {
    return {};
  }

  const tools: ToolSet = {};

  for (const { about, json, name } of box.list) {
    tools[name] = tool({ description: about, inputSchema: jsonSchema(json) });
  }

  return { tools, toolChoice: CHOICES[box.look] };
};
