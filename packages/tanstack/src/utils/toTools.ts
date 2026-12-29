import type { Question } from "@priemskiyyy/muse";
import type { AnyTextAdapter } from "@tanstack/ai";
import type { ModelOptions } from "src/types/ModelOptions";

/**
 * Tools without a function, so that TanStack AI gives the calls to Muse.
 *
 * Some adapters cannot ask for an object and offer tools at once. For those, TanStack AI asks a second time for the object. Once there are no calls left, they get no tools at all, or that would be one request more than Muse has counted.
 */
export const toTools = (
  { tools }: Question,
  {
    adapter,
    modelOptions,
  }: { adapter: AnyTextAdapter; modelOptions: ModelOptions },
) => {
  if (tools === undefined) {
    return {};
  }

  const { isOpen, list } = tools;

  if (
    !isOpen &&
    adapter.supportsCombinedToolsAndSchema?.(modelOptions) !== true
  ) {
    return {};
  }

  const toolChoice: "auto" | "none" = isOpen ? "auto" : "none";

  return {
    toolChoice,
    tools: list.map(({ about, json, name }) => ({
      name,
      description: about,
      inputSchema: json,
    })),
  };
};
