import type { Diagnostic } from "@priemskiyyy/muse";
import type { Line } from "src/types/internal/Line";
import type { Source } from "src/types/internal/Source";
import { BEAT } from "src/utils/internal/BEAT";
import { isDiagnostics } from "src/utils/internal/isDiagnostics";

/** A server that is edited is away for a moment, many times a day. */
const AGAIN = 2_000;

/** Three beats without a word. The line is still open then, and nobody speaks on it any more: the computer was in another network, or the server hangs. */
const SILENCE = 3 * BEAT;

const parse = (text: unknown): unknown => {
  if (typeof text !== "string") {
    return null;
  }

  try {
    const value: unknown = JSON.parse(text);

    return value;
  } catch {
    // Somebody else speaks there.
    return null;
  }
};

/** The questions of a `Muse` behind this address. The line is there while somebody listens. */
export const connect = (url: string): Source => {
  let state: { list: Diagnostic[]; line: Line } = { list: [], line: "opening" };

  return {
    get: () => state,
    subscribe: (listener) => {
      let events: EventSource;
      let timer: ReturnType<typeof setTimeout> | undefined;

      const set = (next: Partial<typeof state>) => {
        state = { ...state, ...next };
        listener();
      };

      const hear = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          events.close();
          set({ line: "lost" });
          open();
        }, SILENCE);
      };

      const open = () => {
        events = new EventSource(url);

        events.addEventListener("beat", hear);

        events.addEventListener(
          "message",
          ({ data }: MessageEvent<unknown>) => {
            const list = parse(data);

            if (isDiagnostics(list)) {
              hear();
              set({ list, line: "open" });
            }
          },
        );

        events.addEventListener("error", () => {
          clearTimeout(timer);
          set({ line: "lost" });

          // A browser tries again by itself after a line that broke, but not after a 404 or a 502.
          if (events.readyState === EventSource.CLOSED) {
            timer = setTimeout(open, AGAIN);
          }
        });
      };

      // What came before stays, and whether the line still does is not known yet.
      state = { ...state, line: "opening" };
      open();

      return () => {
        clearTimeout(timer);
        events.close();
      };
    },
  };
};
