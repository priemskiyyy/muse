import type { Client } from "src/types/Client";
import type { DeepPartial } from "src/types/DeepPartial";
import type { PublicAnswer } from "src/types/PublicAnswer";
import type { SchemaInput } from "src/types/SchemaInput";
import type { SchemaOutput } from "src/types/SchemaOutput";
import type { Served } from "src/types/Served";
import type { ServedQuestion } from "src/types/ServedQuestion";
import type { Written } from "src/types/Written";

/**
 * A client without a server. Whatever comes back is up to the test.
 *
 * @example
 * ```ts
 * const mock: MockClient<typeof server> = createMockClient<typeof server>();
 *
 * mock.answer("fact", { status: "too expensive" });
 * ```
 */
export type MockClient<Server extends Served> = {
  /** What your screens get. */
  muse: Client<Server>;
  /** Every question so far, and the signal that says whether somebody still waits. */
  asked: (ServedQuestion<Server["prompts"]> & { signal: AbortSignal })[];
  /** Shows this as the answer so far. It belongs to the question that is open, or to the next one. */
  write: <Name extends keyof Server["prompts"] & string>(
    prompt: Name,
    partial: DeepPartial<SchemaInput<Server["prompts"][Name]["output"]>> | null,
    options?: { isRestarted?: boolean },
  ) => void;
  /** Ends the question that is open, or the next one. */
  answer: <Name extends keyof Server["prompts"] & string>(
    prompt: Name,
    answer: PublicAnswer<
      Written<SchemaOutput<Server["prompts"][Name]["output"]>>,
      Server["keeps"]
    >,
  ) => void;
};
