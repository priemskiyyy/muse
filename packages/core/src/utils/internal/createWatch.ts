import { BEAT } from "src/utils/internal/BEAT";

/** As many beats may be missing. */
const PATIENCE = 3;

/**
 * Tells when nobody speaks on an open line any more. A phone that changes its network or a server that hangs closes nothing, and `fetch` would wait for ever.
 *
 * It counts beat by beat and not all at once. A phone that has slept wakes up with a timer that is long over, and what waited for it on the line comes a moment later.
 */
export const createWatch = (onSilence: () => void) => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const wait = (beats: number) => {
    timer = setTimeout(() => {
      if (beats === 1) {
        onSilence();
      } else {
        wait(beats - 1);
      }
    }, BEAT);
  };

  const end = () => {
    if (timer !== null) {
      clearTimeout(timer);
    }
  };

  return {
    hear: () => {
      end();
      wait(PATIENCE);
    },
    end,
  };
};
