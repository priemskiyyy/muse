import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import { toTimer } from "src/utils/internal/toTimer";
import { STATUS_CODES } from "src/utils/internal/STATUS_CODES";

const SECOND = 1_000;

/** An answer as a response that nobody keeps. */
export const respondWith = (answer: AnyPublicAnswer) => {
  const headers = new Headers({ "cache-control": "no-store" });

  if ("again" in answer) {
    const wait = toTimer(answer.again.in) ?? SECOND;

    headers.set("retry-after", `${Math.ceil(wait / SECOND)}`);
  }

  return Response.json(answer, {
    status: STATUS_CODES[answer.status],
    headers,
  });
};
