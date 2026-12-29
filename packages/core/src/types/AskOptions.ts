/**
 * What one call may say beside its input.
 *
 * @example
 * ```ts
 * const options: AskOptions = { for: `fact:${job.id}`, signal: request.signal };
 * ```
 */
export type AskOptions = {
  /** What this answer is for. One `for` has one answer and is paid once, however often it is asked. */
  for?: string | undefined;
  /** Stops the model when nobody waits any more. */
  signal?: AbortSignal | undefined;
};
