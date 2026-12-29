import type { Cost } from "src/types/Cost";
import type { Said } from "src/types/Said";

/** Looks something up, as a model does. */
export const callLike = (
  {
    input,
    name,
    rounds = 0,
  }: { input: unknown; name: string; rounds?: number | undefined },
  cost: Cost,
): Said => ({
  status: "called",
  calls: [{ id: `call-${rounds + 1}`, name, input }],
  turn: null,
  cost,
});
