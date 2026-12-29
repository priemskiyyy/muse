import type { Attempt, Diagnostic, ToolUse } from "@priemskiyyy/muse";
import { createElement } from "src/utils/internal/createElement";
import { createTable } from "src/utils/internal/createTable";
import { describeAttempt } from "src/utils/internal/describeAttempt";
import { formatTime } from "src/utils/internal/formatTime";
import { formatUsd } from "src/utils/internal/formatUsd";
import { HINTS } from "src/utils/internal/HINTS";
import { isTrouble } from "src/utils/internal/isTrouble";

const clock = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium" });

const KEEPING: {
  [Store in NonNullable<Diagnostic["store"]>]: string;
} = {
  found: "The answer was kept before, so nobody was asked.",
  kept: "The answer is kept, and the next one gets it for free.",
  "let go": "There was no good answer to keep.",
  broken: "The store did not take the answer. The next one pays again.",
};

const describeTool = ({ status, took, tool }: ToolUse) =>
  `${tool ?? "a tool that is not there"}: ${status}, ${formatTime(took)}`;

const describeTokens = ({ cost: { tokens } }: Attempt) => {
  if (tokens === null) {
    return "unknown";
  }

  return `${tokens.in} in, ${tokens.out} out`;
};

const listAttempts = (attempts: Attempt[]) => ({
  columns: ["Model", "Ended", "Code", "Tokens", "Cost", "Time", "Tools"],
  rows: attempts.map((attempt) => [
    attempt.model,
    describeAttempt(attempt),
    attempt.status === "unavailable" ? (attempt.code ?? "") : "",
    describeTokens(attempt),
    formatUsd(attempt.cost.usd),
    formatTime(attempt.took),
    (attempt.tools ?? []).map(describeTool).join(", "),
  ]),
});

const listNotes = ({ costs, status, store }: Diagnostic) => [
  HINTS[status].text,
  store === null ? null : KEEPING[store],
  costs === "broken"
    ? "The cost could not be written down, so it is missing in `costs`."
    : null,
];

/** It has ended well, and somebody should look at it anyway: a second model costs money and time. */
const toTone = (diagnostic: Diagnostic) => {
  const { tone } = HINTS[diagnostic.status];

  if (tone === "good" && isTrouble(diagnostic)) {
    return "warn";
  }

  return tone;
};

/** One question, and behind it what every model has done. */
export const createQuestion = (diagnostic: Diagnostic) => {
  const { at, attempts, cost, prompt, status, took } = diagnostic;
  const time = createElement("time", "", clock.format(at));
  const state = createElement("span", "status", status);

  const notes = listNotes(diagnostic).flatMap((note) => {
    if (note === null) {
      return [];
    }

    return [createElement("p", "note", note)];
  });

  time.dateTime = new Date(at).toISOString();

  const element = createElement(
    "details",
    "question",
    createElement(
      "summary",
      "",
      time,
      createElement("span", "name", prompt),
      state,
      createElement("span", "number", formatUsd(cost.usd)),
      createElement("span", "number", formatTime(took)),
      createElement(
        "span",
        "models",
        attempts.map(({ model }) => model).join(" → "),
      ),
    ),
    ...notes,
    ...(attempts.length === 0
      ? []
      : [createTable("Attempts", listAttempts(attempts))]),
  );

  element.dataset["tone"] = toTone(diagnostic);

  return element;
};
