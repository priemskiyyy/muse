import type { Run } from "@priemskiyyy/muse";
import { Effect, Stream } from "effect";
import type { LooseAsking } from "src/types/internal/LooseAsking";
import { toFailure } from "src/utils/internal/toFailure";

type State = ReturnType<Run<unknown>["get"]>;

/** The newest state that is not the last one. Whoever reads slowly misses what came between. */
const waitForNext = (
  { answer, get, subscribe }: Run<unknown>,
  last: State | null,
) =>
  Effect.callback<State>((resume) => {
    const look = () => {
      const state = get();

      if (state !== last) {
        resume(Effect.succeed(state));
      }
    };

    const forget = subscribe(look);

    look();
    // The app threw something. Nothing changes then, and nobody would ever be told.
    answer.catch((error: unknown) => resume(Effect.die(error)));

    return Effect.sync(forget);
  });

/** One question as a stream. When its scope closes, because somebody was interrupted or has read enough, the model stops. */
export const createStream =
  (stream: NonNullable<LooseAsking["stream"][string]>) => (input: unknown) =>
    Stream.unwrap(
      Effect.acquireRelease(
        Effect.sync(() => stream(input)),
        ({ stop }) => Effect.sync(stop),
      ).pipe(
        Effect.map((run) =>
          Stream.unfold<State | null, State, unknown, never>(null, (last) => {
            if (last?.status === "done") {
              return Effect.undefined;
            }

            return waitForNext(run, last).pipe(
              Effect.flatMap((state) => {
                if (state.status === "writing" || state.status === "done") {
                  return Effect.succeed([state, state]);
                }

                return toFailure(state);
              }),
            );
          }),
        ),
      ),
    );
