import type { Client, ClientFetch, Served } from "@priemskiyyy/muse/client";
import { createClient } from "@priemskiyyy/muse/client";
import type { server } from "src/hooks/server.fixture";
import { MuseProvider, useMuse, usePrompt } from "src/index";
import type { PromptInput, PromptState } from "src/index";
import { match } from "ts-pattern";

declare const fetchOfExpo: ClientFetch;
declare const smaller: Client<
  Served<Pick<(typeof server)["prompts"], "poem">, false>
>;

// `server.fixture.ts` registers the client, as an app does.
const muse = createClient<typeof server>({ url: "/muse", fetch: fetchOfExpo });

const Fact = ({ state }: { state: PromptState<"fact"> }) =>
  match(state)
    .with({ status: "idle" }, () => null)
    .with({ status: "writing" }, ({ partial }) => <p>{partial?.title}</p>)
    .with({ status: "done" }, ({ data }) => <p>{data.title.trim()}</p>)
    .with({ status: "unavailable" }, ({ again }) => <p>{again.in}</p>)
    .with({ status: "bad input" }, ({ issues }) => <p>{issues.join()}</p>)
    .with(
      { status: "invalid" },
      { status: "refused" },
      { status: "cut off" },
      { status: "too expensive" },
      { status: "stopped" },
      ({ status }) => <p>{status}</p>,
    )
    .exhaustive();

const Screen = () => {
  const { ask, reset, state, stop } = usePrompt("fact");
  const own = useMuse();
  const input: PromptInput<"fact"> = { topic: "space" };

  return (
    <section>
      <Fact state={state} />
      <button onClick={() => ask(input)}>Ask</button>
      <button onClick={stop}>Stop</button>
      <button onClick={reset}>Reset</button>
      <button onClick={() => own.stream.poem(input).stop()}>Poem</button>
    </section>
  );
};

export const App = () => (
  <MuseProvider muse={muse}>
    <Screen />
  </MuseProvider>
);

export const Wrong = () => {
  // @ts-expect-error A prompt that is not open.
  usePrompt("shorter");

  const { ask, state } = usePrompt("fact");

  // @ts-expect-error The input is the one of the prompt.
  const askWrong = () => ask({ about: "space" });

  // @ts-expect-error A person hears no price.
  const { cost } = state;

  // @ts-expect-error A server that keeps nothing has nothing that runs.
  const isRunning = state.status === "running";

  return (
    // @ts-expect-error A client without a prompt that the hooks know.
    <MuseProvider muse={smaller}>
      {`${cost} ${isRunning}`}
      <button onClick={askWrong} />
    </MuseProvider>
  );
};
