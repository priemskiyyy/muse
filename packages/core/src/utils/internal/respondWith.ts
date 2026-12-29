import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import { parseDuration } from "src/utils/internal/parseDuration";
import { STATUS_CODES } from "src/utils/internal/STATUS_CODES";

const SECOND = 1_000;

/** An answer as a response that nobody keeps. */
export const respondWith = (answer: AnyPublicAnswer) => {
  const headers = new Headers({ "cache-control": "no-store" });

  if ("again" in answer) {
    const wait = parseDuration(answer.again.in) ?? SECOND;

    headers.set("retry-after", `${Math.ceil(wait / SECOND)}`);
  }

  return Response.json(answer, {
    status: STATUS_CODES[answer.status],
    headers,
  });
};
