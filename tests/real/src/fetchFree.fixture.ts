import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";

const question = z.object({ model: z.string().endsWith(":free") });

/** Everybody shares these models, so they are busy for a few seconds again and again. */
const PAUSES = [3_000, 6_000, 12_000];

/** A `fetch` that asks only models which cost nothing. The name of every other one throws, before anything is sent. */
export const fetchFree = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  const request = new Request(input, init);

  question.parse(await request.clone().json());

  for (const pause of PAUSES) {
    const response = await fetch(request.clone());

    if (response.status !== 429) {
      return response;
    }

    await sleep(pause, undefined, { signal: request.signal });
  }

  return fetch(request);
};
