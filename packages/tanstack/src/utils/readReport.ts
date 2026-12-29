import { toUnavailable } from "@priemskiyyy/muse";
import type { Price, Said, Unavailable } from "@priemskiyyy/muse";
import type { Report } from "src/types/Report";
import { readField } from "src/utils/readField";
import { readStatus } from "src/utils/readStatus";
import { toCost } from "src/utils/toCost";

const REFUSED = ["refusal", "content_filter"];
const CUT_OFF = ["length", "max_tokens"];
const LOST = ["incomplete-stream", "truncated-stream"];

/** The names of the adapters for something that is no JSON. The other ones of TanStack AI begin with `structured-output-`. */
const GARBLED = ["parse-error", "empty-response"];

const isGarbled = (code: string) =>
  GARBLED.includes(code) || code.startsWith("structured-output-");

const readCode = (error: unknown) => {
  const code = readField(error, "code") ?? readField(error, "errorType");

  if (typeof code === "string") {
    return code;
  }

  return null;
};

const readRetryAfter = (error: unknown) => {
  const wait = readField(error, "retryAfterMs");

  if (typeof wait === "number") {
    return `${wait / 1_000}`;
  }

  return null;
};

/** The adapter for Gemini goes around `wrapFetch`, and says only what `fetch` of Node says. */
const isOffline = (error: unknown) =>
  error === null || readField(error, "message") === "fetch failed";

const explain = (
  { error, text }: Report,
  { code, isAnswered }: { code: string | null; isAnswered: boolean },
): Unavailable => {
  if (isOffline(error) || LOST.includes(code ?? "")) {
    return toUnavailable({ status: null, code: code ?? undefined });
  }

  const status = readStatus(error);

  const said = toUnavailable({
    // Whatever nobody knows is an error on the side of the provider.
    status: status ?? 500,
    code: code ?? `${status ?? "unknown"}`,
    retryAfter: readRetryAfter(error),
  });

  if (!isAnswered && text === "") {
    return said;
  }

  // Whatever was written is paid for. The adapter may have counted a part of it, and that would be too little.
  return { ...said, cost: { usd: null, tokens: null } };
};

/** Some adapters end with an error that has no name, only a text. This stands in all of them. */
const isAtLimit = (error: unknown) =>
  `${readField(error, "message")}`.includes("finish_reason=length");

/** What the model did. The reason comes first, because an answer that was refused or cut off is broken JSON, too, and that is not why. */
export const readReport = (
  report: Report,
  { isAnswered, price }: { isAnswered: boolean; price: Price | null },
): Said => {
  const { answer, error, finish, looks, usages } = report;
  const cost = toCost(price, usages);
  const code = readCode(error);
  const reasons = [finish, code];

  if (reasons.some((reason) => REFUSED.includes(reason ?? ""))) {
    return { status: "refused", cost };
  }

  if (
    reasons.some((reason) => CUT_OFF.includes(reason ?? "")) ||
    isAtLimit(error)
  ) {
    return { status: "cut off", cost };
  }

  if (looks !== null) {
    return { status: "called", ...looks, cost };
  }

  if (answer !== null) {
    return { status: "said", value: answer.value, cost };
  }

  // A provider says at the end what was used. So it got there, and what it wrote is the trouble.
  const isNameless =
    code === null && readStatus(error) === null && usages.length > 0;

  if (isNameless || (code !== null && isGarbled(code))) {
    return { status: "garbled", cost };
  }

  return explain(report, { code, isAnswered });
};
