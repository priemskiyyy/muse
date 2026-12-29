import type { Caught } from "src/types/internal/Caught";

/** Runs the work of a budget. Purse lets go of work that throws, as if it had cost nothing, and a provider does not. So `most` is what it has cost then. */
export const catchWork = async <Value>(
  most: number,
  work: () => Promise<{ used: number; value: Value }>,
): Promise<{ used: number; value: Caught<Value> }> => {
  try {
    const { used, value } = await work();

    return { used, value: { status: "done", value } };
  } catch (error) {
    return { used: most, value: { status: "thrown", error } };
  }
};
