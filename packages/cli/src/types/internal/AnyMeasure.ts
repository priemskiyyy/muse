import type { AnyMuse } from "src/types/internal/AnyMuse";

/** A measure of any prompt. It is a method, so one that wants a certain answer fits, too. */
export type AnyMeasure = {
  measure(answer: {
    input: unknown;
    data: unknown;
    ask: AnyMuse["ask"];
  }): boolean | number | null | Promise<boolean | number | null>;
}["measure"];
