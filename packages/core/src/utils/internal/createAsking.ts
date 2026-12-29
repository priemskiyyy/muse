import type { Asking } from "src/types/Asking";
import type { Prepared } from "src/types/internal/Prepared";
import type { Prompts } from "src/types/Prompts";
import type { Quoting } from "src/types/Quoting";

type Door = (prepared: Prepared, input: unknown, options?: object) => unknown;

/** Gives every prompt a function of its own. The types of the prompts say what goes in and what comes out, so nobody has to assert it. */
export function createAsking<All extends Prompts>(
  prepared: { prompts: All; list: Prepared[] },
  doors: { ask: Door; stream: Door; quote: Door },
): Asking<All> & { quote: Quoting<All> };

export function createAsking(
  { list }: { list: Prepared[] },
  doors: { [kind: string]: Door },
): object {
  const open = (door: Door) =>
    Object.fromEntries(
      list.map((prepared) => [
        prepared.name,
        (input: unknown, options?: object) => door(prepared, input, options),
      ]),
    );

  return Object.fromEntries(
    Object.entries(doors).map(([kind, door]) => [kind, open(door)]),
  );
}
