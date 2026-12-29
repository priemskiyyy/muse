import type { Budget } from "src/types/Budget";
import type { Asked } from "src/types/internal/Asked";
import type { Inquiry } from "src/types/internal/Inquiry";
import type { Prepared } from "src/types/internal/Prepared";
import type { Turn } from "src/types/internal/Turn";
import type { TooExpensive } from "src/types/TooExpensive";
import type { ToolUse } from "src/types/ToolUse";
import { askInRounds } from "src/utils/internal/askInRounds";
import { askModel } from "src/utils/internal/askModel";
import { isOver } from "src/utils/internal/isOver";
import { judge } from "src/utils/internal/judge";
import { toUsed } from "src/utils/internal/toUsed";

type Turned = { used: number; isGood: boolean; value: Asked };

/** Who would say no to more than the worst price. */
const findLimit = (
  worst: number | null,
  { budget, most }: { budget: Budget | null; most: Prepared["most"] },
): { because: TooExpensive; worst: number } | null => {
  // Where somebody has set a limit, no model without a price is asked.
  if (worst === null) {
    return null;
  }

  if (most !== null) {
    return { because: "most", worst };
  }

  if (budget !== null) {
    return { because: "budget", worst };
  }

  return null;
};

/** Asks a model whose money is held, and says how much of it was used. */
export const askInTurn = async (
  { budget, claim, input, now, prepared, screen, signal, tally }: Inquiry,
  { kit, model, name, say, worst }: Turn,
): Promise<Turned> => {
  const { prompt, shape, timeout } = prepared;

  const leave = (value: Asked): Turned => ({ used: 0, isGood: false, value });

  const taken = await claim().catch((error: unknown): Asked => ({
    status: "not asked",
    error,
  }));

  if (taken !== null) {
    return leave(taken);
  }

  const start = now();
  const show = screen?.begin({ model: name, isRestarted: tally.isAsked() });

  // The line for the money may have been long, and the store slow. And whoever watches has just heard that another model begins, and may not want that one. Whoever has left pays nothing.
  if (isOver(signal)) {
    return leave({ status: "stopped" });
  }

  const uses: ToolUse[] = [];
  const { json } = shape;
  const { maxTokens } = prompt;
  let known = 0;

  const heard = await askModel({
    timeout,
    signal,
    partial:
      show === undefined
        ? undefined
        : (value) => show(shape.unwrap(value) ?? null),
    ask: (line) =>
      askInRounds(
        model,
        { prompt: prepared.name, say, json, maxTokens, ...line },
        {
          kit,
          limit: findLimit(worst, { budget, most: prepared.most }),
          note: (use) => uses.push(use),
          now,
          spent: (micro) => {
            known = micro;
          },
        },
      ),
  });

  // Nobody knows what the last round has cost. The ones before may already be more than the worst price.
  const used = toUsed(heard.cost, Math.max(worst ?? 0, known));
  const took = now() - start;
  // A tool that nobody waits for any more may still end, and the bill is written by then.
  const seen = { cost: heard.cost, used, took, uses: [...uses] };

  const fail = (error: unknown): Turned => ({
    used,
    isGood: false,
    value: { status: "failed", error, ...seen },
  });

  if (heard.status === "failed") {
    return fail(heard.error);
  }

  try {
    const outcome = await judge(prepared, { heard, input });

    return {
      used,
      // Whoever has left while it was checked gets nothing.
      isGood: outcome.status === "done" && !isOver(signal),
      value: { status: "asked", heard, outcome, ...seen },
    };
  } catch (error) {
    return fail(error);
  }
};
