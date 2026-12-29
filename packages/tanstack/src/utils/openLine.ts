import type { Loss } from "src/types/Loss";
import { endWith } from "src/utils/endWith";

/**
 * The line to the provider. The clients in the adapters try again by themselves, some of them for an hour, and no option of `chat` can switch that off. So the first request that fails ends the run, and says why better than the error that comes out in the end.
 */
export const openLine = (signal: AbortSignal) => {
  const controller = new AbortController();

  let loss: Loss | null = null;
  let isAnswered = false;

  const lose = (reason: Loss) => {
    loss = reason;
    controller.abort();
  };

  const stop = () => {
    controller.abort();
  };

  signal.addEventListener("abort", stop, { once: true });

  const wrapFetch =
    (next: typeof fetch): typeof fetch =>
    async (input, init) => {
      try {
        const response = await endWith(next(input, init), controller.signal);

        isAnswered = response.ok;

        if (!response.ok) {
          const { headers, status } = response;

          lose({ status, retryAfter: headers.get("retry-after") });
        }

        return response;
      } catch (error) {
        lose({
          status: null,
          ...(error instanceof Error ? { code: error.name } : {}),
        });

        throw error;
      }
    };

  return {
    controller,
    wrapFetch,
    getLoss: () => loss,
    /** Whether the provider has begun to answer, and with that to count tokens. */
    isAnswered: () => isAnswered,
    close: () => {
      signal.removeEventListener("abort", stop);
    },
  };
};
