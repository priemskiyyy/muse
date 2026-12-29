import type { Question } from "src/types/Question";

/**
 * What a mock model says: an answer, or a function that makes one out of the question. With that, a test of many at once sees whether each one got its own.
 *
 * @example
 * ```ts
 * const moon: MockAnswer<{ title: string }> = { title: "Moon" };
 * const echo: MockAnswer<{ title: string }> = ({ say }) => ({ title: JSON.stringify(say) });
 * ```
 */
export type MockAnswer<Value> = Value | ((question: Question) => Value);
