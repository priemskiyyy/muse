import type { Watched } from "src/types/internal/Watched";
import { BEAT } from "src/utils/internal/BEAT";

/**
 * All that is remembered, again after every question. That is some kilobytes, and nobody has to know which ones the other side has already: also not after a line that broke.
 *
 * Whoever may see it is asked again with every beat, because a tab stays open longer than a session.
 *
 * It only writes when somebody reads, so a slow one skips a list and never gets an old one.
 */
export const writeDiagnostics = (
  { diagnostics }: Watched,
  isAllowed: () => boolean | Promise<boolean>,
) => {
  const encoder = new TextEncoder();

  let last: unknown = null;

  let leave = () => {};

  const waitForChange = () =>
    new Promise<void>((resolve) => {
      const forget = diagnostics.subscribe(() => {
        forget();
        resolve();
      });

      leave = forget;
    });

  let beat: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(beat);
    leave();
  };

  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    start: (controller) => {
      const check = async () => {
        if (!(await isAllowed())) {
          stop();
          controller.close();
        } else if (controller.desiredSize === 1) {
          // Only when the last one was read.
          controller.enqueue(
            encoder.encode("event: beat\ndata: still here\n\n"),
          );
        }
      };

      beat = setInterval(() => {
        check().catch((error: unknown) => {
          stop();
          controller.error(error);
        });
      }, BEAT);
    },
    pull: async (controller) => {
      if (diagnostics.get() === last) {
        await waitForChange();
      }

      const list = diagnostics.get();

      last = list;
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(list)}\n\n`));
    },
    cancel: stop,
  });
};
