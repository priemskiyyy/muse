import type { Attempt } from "src/types/Attempt";
import type { CostLine } from "src/types/CostLine";
import { toMicro } from "src/utils/internal/toMicro";

/** What a question adds to the costs: one line for every model that was asked. */
export const toCostLines = (prompt: string, attempts: Attempt[]) => {
  const lines = new Map<string, Omit<CostLine, "day">>();

  for (const { cost, model, status } of attempts) {
    // Nobody has asked one that could not be paid.
    if (status === "too expensive" && cost.usd === 0) {
      continue;
    }

    const before = lines.get(model) ?? {
      prompt,
      model,
      attempts: 0,
      micro: 0,
      unknown: 0,
    };

    lines.set(model, {
      ...before,
      attempts: before.attempts + 1,
      micro: before.micro + toMicro(cost.usd ?? 0),
      unknown: before.unknown + Number(cost.usd === null),
    });
  }

  return [...lines.values()];
};
