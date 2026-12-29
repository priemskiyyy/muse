import type { PublicShown } from "src/types/internal/PublicShown";
import type { ClientFetch } from "src/types/ClientFetch";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";
import { createEventReader } from "src/utils/internal/createEventReader";
import { LOST } from "src/utils/internal/LOST";

/** Shows an answer while it grows, and gives its end. A line that breaks before the last event is whole gives no answer, however much was there. */
export const readEvents = async (
  response: Awaited<ReturnType<ClientFetch>>,
  { hear, show }: { show: (shown: PublicShown) => void; hear: () => void },
): Promise<AnyPublicAnswer> => {
  const read = createEventReader(show);

  if (!response.body) {
    return read(await response.text()) ?? LOST;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  for (;;) {
    hear();

    const { done, value } = await reader.read();

    if (done) {
      return LOST;
    }

    const answer = read(decoder.decode(value, { stream: true }));

    if (answer !== null) {
      return answer;
    }
  }
};
