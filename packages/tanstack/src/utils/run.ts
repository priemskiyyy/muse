import type { Question } from "@priemskiyyy/muse";
import { chat, parsePartialJSON } from "@tanstack/ai";
import type { AnyTextAdapter } from "@tanstack/ai";
import type { ModelOptions } from "src/types/ModelOptions";
import type { Report } from "src/types/Report";
import type { openLine } from "src/utils/openLine";
import { readField } from "src/utils/readField";
import { readInput } from "src/utils/readInput";
import { toMessages } from "src/utils/toMessages";
import { toTools } from "src/utils/toTools";
import { toTurn } from "src/utils/toTurn";

/** Asks, and writes down what the adapter tells. Whether somebody watches or not, it is the same request. */
export const run = async ({
  adapter,
  line,
  modelOptions,
  question,
}: {
  adapter: AnyTextAdapter;
  line: ReturnType<typeof openLine>;
  modelOptions: ModelOptions;
  question: Question;
}): Promise<Report> => {
  const { json, partial, prompt, tools } = question;
  const messages = toMessages(question);

  const report: Report = {
    finish: null,
    error: null,
    usages: [],
    answer: null,
    text: "",
    looks: null,
  };

  const show = (delta: string) => {
    report.text += delta;

    const value: unknown = parsePartialJSON(report.text);

    if (typeof value === "object" && value !== null) {
      partial?.(value);
    }
  };

  const chunks = chat({
    adapter,
    stream: true,
    // The provider keeps what questions of one prompt have in common, and this is the name for it.
    threadId: prompt,
    messages,
    ...toTools(question, { adapter, modelOptions }),
    // Some models answer at once when they get a schema, and never call a tool.
    ...(tools?.look === "must" ? {} : { outputSchema: json }),
    modelOptions,
    abortController: line.controller,
    wrapFetch: line.wrapFetch,
    // Errors are in the log if nobody says no, and the question may be in them.
    debug: false,
    middleware: [
      {
        name: "muse",
        // The sum of these, because `onFinish` leaves out the request that makes the object.
        onUsage: (_, usage) => {
          report.usages.push(usage);
        },
        // Whatever comes after this would be a question that Muse knows nothing of.
        onToolPhaseComplete: (context, { toolCalls }) => {
          report.looks = {
            calls: toolCalls.map(
              ({ function: { arguments: text, name }, id }) => ({
                id,
                name,
                input: readInput(text),
              }),
            ),
            turn: toTurn(context.messages.slice(messages.length)),
          };
          context.abort();
        },
        // The only place that has the reason. Outside, a refused answer looks like a broken one.
        onChunk: (_, chunk) => {
          if (chunk.type === "RUN_FINISHED") {
            report.finish = chunk.finishReason;
          }

          if (chunk.type === "RUN_ERROR") {
            report.error = chunk;
          }
        },
      },
    ],
  });

  for await (const chunk of chunks) {
    if (chunk.type === "TEXT_MESSAGE_CONTENT") {
      show(chunk.delta);
    }

    if (
      chunk.type === "CUSTOM" &&
      chunk.name === "structured-output.complete"
    ) {
      report.answer = { value: readField(chunk.value, "object") };
    }
  }

  return report;
};
