import type { Answer } from "src/types/Answer";
import type { AnyPrompt } from "src/types/AnyPrompt";
import type { EvaluationReport } from "src/types/EvaluationReport";
import type { SchemaInput } from "src/types/SchemaInput";
import type { SchemaOutput } from "src/types/SchemaOutput";

/**
 * What `evaluate` found out. The `report` is for a file, and the `answers` are for whoever wants to read them.
 *
 * @example
 * ```ts
 * const read = ({ answers }: Evaluation<typeof fact>) =>
 *   answers.filter(({ scores }) => scores.short === 0).map(({ answer }) => answer);
 * ```
 */
export type Evaluation<One extends AnyPrompt> = {
  report: EvaluationReport;
  /** All of them, in the order of the examples. */
  answers: {
    input: SchemaInput<One["input"]>;
    answer: Answer<SchemaOutput<One["output"]>>;
    /** Empty when there was no good answer. */
    scores: { [measure: string]: number | null };
  }[];
  /** What all of it has cost together, with the judges, in dollars. A cost that nobody knows is the worst that it could be. */
  spent: number;
};
