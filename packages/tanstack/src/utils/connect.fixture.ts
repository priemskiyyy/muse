import { onTestFinished, vi } from "vitest";

type Request = {
  body: string;
  signal: AbortSignal | undefined;
  /** Node passes a stop on to a `Request` only as long as somebody holds it. */
  held?: globalThis.Request;
};

const readRequest = async (
  input: unknown,
  init: RequestInit | undefined,
): Promise<Request> => {
  // The client of OpenRouter makes a `Request`, and the other ones do not.
  if (input instanceof globalThis.Request) {
    return {
      body: await input.clone().text(),
      signal: input.signal,
      held: input,
    };
  }

  return {
    body: await new Response(init?.body ?? "").text(),
    signal: init?.signal ?? undefined,
  };
};

/** Puts a provider behind every address, until the test is over, and writes down what it is asked. */
export const connect = (
  answer: (request: Request) => Response | Promise<Response>,
) => {
  const requests: Request[] = [];

  vi.stubGlobal(
    "fetch",
    async (input: unknown, init: RequestInit | undefined) => {
      const request = await readRequest(input, init);

      requests.push(request);

      return answer(request);
    },
  );

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });

  return requests;
};
