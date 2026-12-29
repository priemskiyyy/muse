import type { ClientFetch } from "src/types/ClientFetch";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import { isPublicAnswer } from "src/utils/internal/isPublicAnswer";
import { LOST } from "src/utils/internal/LOST";
import { parseJson } from "src/utils/internal/parseJson";
import { readRetryAfter } from "src/utils/internal/readRetryAfter";
import { STATUS_CODES } from "src/utils/internal/STATUS_CODES";

type ClientResponse = Awaited<ReturnType<ClientFetch>>;

/** The answer in a response that came at once. Your own check in front of the route may have said no, and then only the status is worth something. */
export const readResponse = async (
  response: ClientResponse,
): Promise<AnyPublicAnswer> => {
  const value = parseJson(await response.text());

  if (isPublicAnswer(value)) {
    // Your own check may say `refused`, too. A 403 beside it is none of ours.
    const isOurs = [200, STATUS_CODES[value.status]].includes(response.status);

    if (isOurs) {
      return value;
    }
  }

  const wait = response.headers.get("retry-after");

  return {
    status: "unavailable",
    again: wait === null ? LOST.again : { in: readRetryAfter(wait) },
    code: `${response.status}`,
  };
};
