import { Effect } from "effect";

export const toFailure = <Given extends { status: string }>({
  status,
  ...rest
}: Given) => {
  // Whoever stopped has interrupted the fiber, and nobody hears anything else of it.
  if (status === "stopped") {
    return Effect.interrupt;
  }

  return Effect.fail({ _tag: status, ...rest });
};
