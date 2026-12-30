import type { Cost } from "src/types/Cost";
import type { Heard } from "src/types/internal/Heard";
import type { Model } from "src/types/Model";
import type { Question } from "src/types/Question";
import type { TooExpensive } from "src/types/TooExpensive";
import type { Toolbox } from "src/types/Toolbox";
import type { ToolRound } from "src/types/ToolRound";
import type { ToolUse } from "src/types/ToolUse";
import { addCosts } from "src/utils/internal/addCosts";
import { createFree } from "src/utils/internal/createFree";
import { priceRequest } from "src/utils/internal/priceRequest";
import { readCost } from "src/utils/internal/readCost";
import type { Toolkit } from "src/utils/internal/Toolkit";
import { toUsed } from "src/utils/internal/toUsed";

/**
 * Asks a model, runs the tools that it calls, and shows it what they gave, until it answers. All of that is one attempt: one time, one price, and one line in the bill.
 */
export const askInRounds = async (
  model: Model,
  question: Omit<Question, "tools">,
  {
    kit,
    limit,
    note,
    now,
    spent,
  }: {
    kit: Toolkit | null;
    /** The worst price of all rounds, and what would be wrong with paying more. `null` when nobody has set a limit. */
    limit: { because: TooExpensive; worst: number } | null;
    note: (use: ToolUse) => void;
    now: () => number;
    /** Hears what all rounds so far have used, because the next one may never end. */
    spent: (micro: number) => void;
  },
): Promise<Heard> => {
  const { partial, ...asked } = question;
  const { signal } = question;
  const { price } = model;
  const tools = kit?.tools ?? null;

  let hasLooked = false;

  const noteLook = (use: ToolUse) => {
    note(use);

    if (use.status === "ran") {
      hasLooked = true;
    }
  };

  const findLook = (left: number): Toolbox["look"] => {
    if (tools?.mustLookUp === true && !hasLooked) {
      return "must";
    }

    if (left > 0) {
      return "may";
    }

    return "done";
  };

  const askNext = async (
    rounds: ToolRound[],
    before: { cost: Cost; left: number; spent: number },
  ): Promise<Heard> => {
    const { left } = before;
    const look = findLook(left);

    // Whatever it says now would not count, so nobody pays for it.
    if (look === "must" && left === 0) {
      return { status: "guessed", cost: before.cost };
    }

    // Only somebody without a limit asks a model whose price nobody knows.
    const most = priceRequest({ ...question, price, tools }, rounds) ?? 0;

    // A model that takes more than its price says could go on with that in every round.
    if (limit !== null && before.spent + most > limit.worst) {
      const { because } = limit;

      return { status: "too expensive", because, cost: before.cost };
    }

    const said = await model.ask({
      ...asked,
      // Nobody gets to see an answer that does not count.
      ...(partial === undefined || look === "must" ? {} : { partial }),
      ...(tools === null ? {} : { tools: { list: tools.list, rounds, look } }),
    });

    const own = readCost(said.cost);
    const cost = addCosts(before.cost, own);

    const isAnswer = said.status === "said" || said.status === "garbled";

    if (look === "must" && isAnswer) {
      return { status: "guessed", cost };
    }

    if (said.status !== "called") {
      return { ...said, cost };
    }

    const used = before.spent + toUsed(own, most);

    spent(used);

    // An adapter that does not listen may answer after everybody has left, and then no tool runs any more.
    if (signal.aborted) {
      return { status: "stopped", cost };
    }

    // It may look up nothing more, or never could. So this is no answer.
    if (kit === null || left === 0 || said.calls.length === 0) {
      return { status: "garbled", cost };
    }

    const results = await kit
      .use(said.calls, { left, note: noteLook, now, signal })
      .then(
        (list) => ({ list }),
        (error: unknown) => ({ error }),
      );

    if ("error" in results) {
      return { status: "failed", error: results.error, cost };
    }

    if (signal.aborted) {
      return { status: "stopped", cost };
    }

    return askNext([...rounds, { turn: said.turn, results: results.list }], {
      cost,
      left: Math.max(0, left - said.calls.length),
      spent: used,
    });
  };

  return askNext([], { cost: createFree(), left: tools?.calls ?? 0, spent: 0 });
};
