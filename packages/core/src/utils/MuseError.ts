import type { MuseErrorCode } from "src/types/MuseErrorCode";

/**
 * A mistake of whoever wrote the program, with a `code` to branch on. It never has the text of a question or of an answer in it, only what a schema says about one.
 *
 * @example
 * ```ts
 * try {
 *   await muse.ask.fact(await request.json());
 * } catch (error) {
 *   if (error instanceof MuseError && error.code === "bad input") {
 *     return new Response("What about?", { status: 400 });
 *   }
 *
 *   throw error;
 * }
 * ```
 */
export class MuseError extends Error {
  override name = "MuseError";
  code;

  constructor(code: MuseErrorCode, message: string, options?: ErrorOptions) {
    super(`Muse: ${message}`, options);

    this.code = code;
  }
}
