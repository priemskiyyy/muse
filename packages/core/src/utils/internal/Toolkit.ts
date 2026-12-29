import type { PreparedTool } from "src/types/internal/PreparedTool";
import type { PreparedTools } from "src/types/internal/PreparedTools";
import type { ToolCall } from "src/types/ToolCall";
import type { ToolUse } from "src/types/ToolUse";
import { countBytes } from "src/utils/internal/countBytes";
import { formatIssues } from "src/utils/internal/formatIssues";
import { MARKS } from "src/utils/internal/MARKS";
import { markUntrusted } from "src/utils/internal/markUntrusted";
import { onAbort } from "src/utils/internal/onAbort";
import { toCanonical } from "src/utils/internal/toCanonical";

const UNKNOWN = "There is no such tool.";
const TOO_MANY = "No calls are left. Answer with what you know.";
const TOO_LONG = "The result is too long. Ask for less.";

const toText = (result: unknown) => {
  if (typeof result === "string") {
    return result;
  }

  // Nothing at all is no JSON, and a tool that found nothing may give that.
  return JSON.stringify(result) ?? "null";
};

/** The tools of one question. The same call runs once, also when another model makes it again. */
export class Toolkit {
  #runs = new Map<string, Promise<unknown>>();
  tools;

  constructor(tools: PreparedTools) {
    this.tools = tools;
  }

  /** Runs what a model called, all at once. `left` is how many calls it still has. */
  use(
    calls: ToolCall[],
    {
      left,
      note,
      now,
      signal,
    }: {
      left: number;
      note: (use: ToolUse) => void;
      now: () => number;
      signal: AbortSignal;
    },
  ) {
    return Promise.all(
      calls.map(async ({ id, input, name }, index) => {
        const one = this.tools.all.get(name);

        if (one === undefined) {
          note({ tool: null, status: "unknown", took: 0 });

          return { id, name, text: UNKNOWN };
        }

        if (index >= left) {
          note({ tool: name, status: "too many", took: 0 });

          return { id, name, text: TOO_MANY };
        }

        const start = now();
        const { status, text } = await this.#run(one, input, signal);

        note({ tool: name, status, took: now() - start });

        return { id, name, text };
      }),
    );
  }

  async #run(
    { bytes, name, shape, tool }: PreparedTool,
    given: unknown,
    signal: AbortSignal,
  ): Promise<{ text: string; status: "ran" | "bad input" | "too long" }> {
    const read = await tool.input["~standard"].validate(shape.unwrap(given));

    if (read.issues !== undefined) {
      const issues = formatIssues(read.issues).map((issue) => `- ${issue}`);

      return {
        status: "bad input",
        text: `This input is wrong. Fix it and call again:\n${issues.join("\n")}`,
      };
    }

    const result = await this.#runOnce(
      `${name}:${toCanonical(given)}`,
      signal,
      async () => tool.run(read.value, { signal }),
    );

    const text = markUntrusted(toText(result));

    if (countBytes(text) - MARKS > bytes) {
      return { status: "too long", text: TOO_LONG };
    }

    return { status: "ran", text };
  }

  #runOnce(key: string, signal: AbortSignal, run: () => Promise<unknown>) {
    const before = this.#runs.get(key);

    if (before !== undefined) {
      return before;
    }

    // Whoever calls it next does not wait for one that was stopped in the middle.
    const leave = onAbort(signal, () => this.#runs.delete(key));
    const first = run().finally(leave);

    this.#runs.set(key, first);

    return first;
  }
}
