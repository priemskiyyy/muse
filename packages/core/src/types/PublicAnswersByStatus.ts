import type { PublicAnswer } from "src/types/PublicAnswer";

/**
 * One answer for each status that a stranger can hear.
 *
 * @example
 * ```ts
 * const answers: PublicAnswersByStatus<{ title: string }> = createPublicAnswers({ title: "Moon" });
 * ```
 */
export type PublicAnswersByStatus<Data, Keeps extends boolean = false> = {
  [Status in PublicAnswer<Data, Keeps>["status"]]: Extract<
    PublicAnswer<Data, Keeps>,
    { status: Status }
  >;
};
