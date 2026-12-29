import { readTape } from "src/testing/internal/readTape";
import { Recorder } from "src/testing/internal/Recorder";
import type { Tape } from "src/types/Tape";

/**
 * Keeps what real models said, so that a test can hear it again without a network. `muse record` of `@priemskiyyy/muse-cli` writes such a file.
 *
 * It finds an answer by the whole question: the model, the text, the schema, the limit and the tools. Whoever changes a prompt has to record it again, and that is right: nobody knows what the model says now.
 *
 * @example
 * ```ts
 * import lines from "../muse.tape.json";
 *
 * const muse = createTape(lines).play(app.muse);
 *
 * expect(await writeFact(muse)).toBe("It drifts away.");
 * ```
 */
export const createTape = (lines: unknown = []): Tape =>
  new Recorder(readTape(lines));
