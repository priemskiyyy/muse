import { createDesk } from "src/mock/internal/createDesk";
import type { MockClient } from "src/types/MockClient";
import type { PublicAct } from "src/types/internal/PublicAct";
import type { Served } from "src/types/Served";
import { openDoors } from "src/utils/internal/openDoors";
import { startClientRun } from "src/utils/internal/startClientRun";

/**
 * A client without a server, for the test or the story of a screen. You say what comes back, before or after somebody asked.
 *
 * @example
 * ```tsx
 * const { muse, write, answer } = createMockClient<typeof server>();
 *
 * render(<MuseProvider muse={muse}><Fact /></MuseProvider>);
 *
 * await user.click(screen.getByText("Tell me more"));
 * write("fact", { title: "Mo" });
 * answer("fact", { status: "done", data: { title: "Moon", text: "It drifts away." } });
 * ```
 */
export function createMockClient<
  Server extends Served = never,
  // Without its type, nobody would know which prompts there are.
>(): [Server] extends [never]
  ? "Say which server it is: createMockClient<typeof server>()"
  : MockClient<Server>;

export function createMockClient(): unknown {
  const desks = new Map<string, ReturnType<typeof createDesk>>();
  const asked: { prompt: string; input: unknown; signal: AbortSignal }[] = [];

  const getDesk = (prompt: string) => {
    const desk = desks.get(prompt) ?? createDesk();

    desks.set(prompt, desk);

    return desk;
  };

  const start = (
    prompt: string,
    input: unknown,
    options?: { signal?: AbortSignal },
  ) =>
    startClientRun({
      signal: options?.signal,
      receive: ({ show, signal }) => {
        asked.push({ prompt, input, signal });

        return getDesk(prompt).ask({ show, signal });
      },
    });

  const act = (prompt: string, one: PublicAct) => getDesk(prompt).act(one);

  return {
    muse: {
      ask: openDoors((...question) => start(...question).answer),
      stream: openDoors(start),
    },
    asked,
    write: (
      prompt: string,
      partial: unknown,
      { isRestarted = false }: { isRestarted?: boolean } = {},
    ) => act(prompt, { shown: { partial, isRestarted } }),
    answer: (
      prompt: string,
      answer: Extract<PublicAct, { shown?: undefined }>["answer"],
    ) => act(prompt, { answer }),
  };
}
