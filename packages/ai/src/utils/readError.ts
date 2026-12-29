import { toUnavailable } from "@priemskiyyy/muse";
import type { Unavailable } from "@priemskiyyy/muse";
import { APICallError } from "ai";
import { readField } from "src/utils/readField";

/** `fetch` throws a `TypeError` when it reaches nobody, and the AI SDK makes an `APICallError` without a status of it. */
const isOffline = (error: unknown) =>
  APICallError.isInstance(error) || error instanceof TypeError;

const readRetryAfter = (error: unknown) => {
  if (APICallError.isInstance(error)) {
    return error.responseHeaders?.["retry-after"];
  }

  return undefined;
};

/** An error of a stream is no `Error`, and has a `type` such as `overloaded_error`. */
const readCode = (error: unknown) => {
  const code = readField(error, error instanceof Error ? "name" : "type");

  if (typeof code === "string") {
    return code;
  }

  return "unknown";
};

const explain = (error: unknown) => {
  // The ones of the gateway have it, too, and are no `APICallError`.
  const status = readField(error, "statusCode");

  if (typeof status === "number") {
    return toUnavailable({ status, retryAfter: readRetryAfter(error) });
  }

  // Whatever nobody knows is an error on the side of the provider.
  return toUnavailable({
    status: isOffline(error) ? null : 500,
    code: readCode(error),
  });
};

/** Why the provider gave no answer. `hasWritten` is whether it had begun with one. */
export const readError = (
  error: unknown,
  { hasWritten }: { hasWritten: boolean },
): Unavailable => {
  const said = explain(error);

  if (error instanceof Error && !hasWritten) {
    return said;
  }

  // Whatever was written is paid for, and nobody says how much that was.
  return { ...said, cost: { usd: null, tokens: null } };
};
