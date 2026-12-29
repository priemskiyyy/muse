import type { PublicAnswersByStatus } from "src/types/PublicAnswersByStatus";

/**
 * One answer of every kind that a page can get, for a screen that has to do with all of them. A server that keeps answers (`for`) has one more: say so with `keeps`.
 *
 * @example
 * ```tsx
 * const mock = createMockClient<typeof server>();
 *
 * test.each(Object.values(createPublicAnswers(MOON)))("the page says something about $status", (answer) => {
 *   mock.answer("fact", answer);
 *   render(<MuseProvider muse={mock.muse}><Fact /></MuseProvider>);
 * });
 * ```
 */
export function createPublicAnswers<Data>(
  data: Data,
): PublicAnswersByStatus<Data>;

export function createPublicAnswers<Data>(
  data: Data,
  options: { keeps: true },
): PublicAnswersByStatus<Data, true>;

export function createPublicAnswers<Data>(
  data: Data,
  { keeps }: { keeps: boolean } = { keeps: false },
): PublicAnswersByStatus<Data> {
  const running: Pick<PublicAnswersByStatus<Data, true>, "running"> = {
    running: { status: "running", again: { in: "5s" } },
  };

  return {
    done: { status: "done", data },
    invalid: { status: "invalid" },
    refused: { status: "refused" },
    "cut off": { status: "cut off" },
    "too expensive": { status: "too expensive" },
    unavailable: { status: "unavailable", again: { in: "60s" } },
    "bad input": { status: "bad input", issues: ["topic: Too short"] },
    ...(keeps ? running : {}),
  };
}
