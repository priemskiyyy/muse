// A page with React. It is only compiled: the browser tests run one.
import { createClient } from "@priemskiyyy/muse/client";
import { MuseDevtools } from "@priemskiyyy/muse-devtools/react";
import { MuseProvider, usePrompt } from "@priemskiyyy/muse-react";
import type { server } from "./web.ts";

const muse = createClient<typeof server>({ url: "/muse", fetch });

declare module "@priemskiyyy/muse-react" {
  interface Register {
    muse: typeof muse;
  }
}

const Fact = () => {
  const { ask, state, stop } = usePrompt("fact");

  if (state.status === "writing") {
    return <button onClick={stop}>{state.partial?.title}</button>;
  }

  if (state.status === "done") {
    return <p>{state.data.title.trim()}</p>;
  }

  return (
    <button onClick={() => ask({ topic: "space" })}>{state.status}</button>
  );
};

export const App = () => (
  <MuseProvider muse={muse}>
    <Fact />
    <MuseDevtools url="/muse-devtools" />
  </MuseProvider>
);
