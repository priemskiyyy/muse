import { MuseDevtools } from "@priemskiyyy/muse-devtools/react";
import { MuseProvider, usePrompt } from "@priemskiyyy/muse-react";
import type { PromptState } from "@priemskiyyy/muse-react";
import { Component, useState } from "react";
import type { ReactNode } from "react";
import { muse } from "src/muse";
import { match } from "ts-pattern";

const Answer = ({ state }: { state: PromptState<"fact"> }) =>
  match(state)
    .with({ status: "idle" }, () => <p>Nobody has asked</p>)
    .with({ status: "writing" }, ({ partial }) => (
      <p>{`${partial?.title ?? "..."} ${partial?.text ?? ""}`}</p>
    ))
    .with({ status: "done" }, ({ data }) => (
      <p>{`${data.title}: ${data.text}`}</p>
    ))
    .with({ status: "unavailable" }, ({ again }) => (
      <p>{`Again in ${again.in}`}</p>
    ))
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

const Fact = () => {
  const [topic, setTopic] = useState("");
  const { ask, reset, state, stop } = usePrompt("fact");

  return (
    <section>
      <input
        aria-label="topic"
        value={topic}
        onChange={(event) => setTopic(event.target.value)}
      />
      <button onClick={() => ask({ topic })}>Ask</button>
      <button onClick={stop}>Stop</button>
      <button onClick={reset}>Reset</button>
      <output aria-label="status">{state.status}</output>
      <Answer state={state} />
    </section>
  );
};

class Boundary extends Component<
  { children: ReactNode },
  { message: string | null }
> {
  override state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  override render() {
    if (this.state.message !== null) {
      return <p role="alert">{this.state.message}</p>;
    }

    return this.props.children;
  }
}

export const App = () => {
  const [place, setPlace] = useState<"fact" | "elsewhere" | "lost">("fact");

  const [room, setRoom] = useState("");

  return (
    <main>
      <button onClick={() => setPlace("elsewhere")}>Leave</button>
      <button onClick={() => setPlace("lost")}>Lose the provider</button>
      <label>
        devtools
        <input value={room} onChange={({ target }) => setRoom(target.value)} />
      </label>
      {place === "fact" ? (
        <MuseProvider muse={muse}>
          <Fact />
        </MuseProvider>
      ) : null}
      {room === "" ? null : <MuseDevtools url={`/devtools/${room}`} />}
      {place === "lost" ? (
        <Boundary>
          <Fact />
        </Boundary>
      ) : null}
    </main>
  );
};
