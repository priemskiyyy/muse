import type { Answer } from "src/types/Answer";

type All<Data> = Answer<Data, { for: string; signal: AbortSignal }>;

/**
 * One answer for each status.
 *
 * @example
 * ```ts
 * const answers: AnswersByStatus<{ title: string }> = createAnswers({ title: "Moon" });
 * ```
 */
export type AnswersByStatus<Data> = {
  [Status in All<Data>["status"]]: Extract<All<Data>, { status: Status }>;
};
