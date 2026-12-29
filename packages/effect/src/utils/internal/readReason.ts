import { toUnavailable } from "@priemskiyyy/muse";
import type { Said } from "@priemskiyyy/muse";
import { Duration } from "effect";
import type { AiError } from "effect/ai";

type Reason = AiError.AiErrorReason;

/** What each reason would be as a status of HTTP, for a provider that did not say one. `null` is for a line that broke. Another reason does not compile before it is in here. */
const STATUSES: { [Tag in Reason["_tag"]]: number | null } = {
  RateLimitError: 429,
  QuotaExhaustedError: 402,
  AuthenticationError: 401,
  ContentPolicyError: 400,
  InvalidRequestError: 400,
  InvalidUserInputError: 400,
  UnsupportedSchemaError: 400,
  RequestRejectedError: 400,
  NetworkError: null,
  InternalProviderError: 500,
  // It was answered, so somebody pays for it, and nobody knows how much.
  InvalidResponseError: 500,
  InvalidOutputError: 500,
  StructuredOutputError: 500,
  UnknownError: 500,
  // Muse gives it no tools.
  ToolNotFoundError: 500,
  ToolParameterValidationError: 500,
  InvalidToolResultError: 500,
  ToolResultEncodingError: 500,
  ToolConfigurationError: 500,
  ToolkitRequiredError: 500,
};

const readStatus = (reason: Reason) => {
  const status = "http" in reason ? reason.http?.response?.status : undefined;

  return status ?? STATUSES[reason._tag];
};

const readRetryAfter = (reason: Reason) => {
  if (reason._tag !== "RateLimitError" || reason.retryAfter === undefined) {
    return undefined;
  }

  return `${Math.ceil(Duration.toSeconds(reason.retryAfter))}`;
};

/** Why the provider gave no answer. The message stays out of it, because the question may be in there. */
export const readReason = (reason: Reason): Said => {
  const said = toUnavailable({
    status: readStatus(reason),
    code: reason._tag,
    retryAfter: readRetryAfter(reason),
  });

  if (reason._tag === "ContentPolicyError") {
    return { status: "refused", cost: said.cost };
  }

  return said;
};
