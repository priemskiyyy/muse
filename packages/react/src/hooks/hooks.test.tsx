// @vitest-environment jsdom
import { createMockClient } from "@priemskiyyy/muse/mock";
import { createPublicAnswers } from "@priemskiyyy/muse/testing";
import { act, cleanup, configure, renderHook } from "@testing-library/react";
import { Activity, useEffect } from "react";
import type { PropsWithChildren } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { MuseProvider } from "src/context/MuseProvider";
import type { server } from "src/hooks/server.fixture";
import { useMuse } from "src/hooks/useMuse";
import { usePrompt } from "src/hooks/usePrompt";
import type { PromptName } from "src/types/PromptName";
import type { UsedPrompt } from "src/types/UsedPrompt";
import { afterEach, expect, test, vi } from "vitest";

type Mode = "visible" | "hidden";

const MOON = { title: "Moon", text: "It drifts away." };
const TOPIC = { topic: "space" };

// Around the whole root. A `StrictMode` further down does not run the effects twice.
configure({ reactStrictMode: true });

afterEach(cleanup);

const start = () => {
  const mock = createMockClient<typeof server>();

  const Wrapper = ({ children }: PropsWithChildren) => (
    <MuseProvider muse={mock.muse}>{children}</MuseProvider>
  );

  return {
    ...mock,
    Wrapper,
    ...renderHook(() => usePrompt("fact"), { wrapper: Wrapper }),
  };
};

const rest = () => act(() => Promise.resolve());

test("a screen is idle, sees the answer grow, and shows the checked one", async () => {
  const { answer, asked, result, write } = start();

  expect(result.current.state).toEqual({ status: "idle" });
  expect(asked).toHaveLength(0);

  act(() => result.current.ask(TOPIC));
  expect(result.current.state).toMatchObject({
    status: "writing",
    partial: null,
  });

  act(() => write("fact", { title: "Mo" }));
  expect(result.current.state).toMatchObject({ partial: { title: "Mo" } });

  await act(async () => answer("fact", { status: "done", data: MOON }));
  expect(result.current.state).toEqual({ status: "done", data: MOON });
  expect(asked).toMatchObject([{ prompt: "fact", input: TOPIC }]);
});

test("a screen gets every answer that there is", async () => {
  const { answer, result } = start();

  for (const one of Object.values(createPublicAnswers(MOON))) {
    act(() => result.current.ask(TOPIC));
    await act(async () => answer("fact", one));
    expect(result.current.state).toEqual(one);
  }
});

test("a new question stops the old one, and its late answer is not heard", async () => {
  const { answer, asked, result } = start();

  act(() => result.current.ask({ topic: "old" }));
  act(() => result.current.ask({ topic: "new" }));

  expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, false]);
  await rest();
  expect(result.current.state).toMatchObject({ status: "writing" });

  await act(async () => answer("fact", { status: "done", data: MOON }));
  expect(result.current.state).toMatchObject({ status: "done" });
});

test("a person stops it, and starts from the beginning", async () => {
  const { asked, result } = start();

  act(() => result.current.stop());
  expect(result.current.state).toEqual({ status: "idle" });

  act(() => result.current.ask(TOPIC));
  act(() => result.current.stop());
  expect(result.current.state).toEqual({ status: "stopped" });
  expect(asked[0]?.signal.aborted).toBe(true);

  act(() => result.current.ask(TOPIC));
  act(() => result.current.reset());
  expect(result.current.state).toEqual({ status: "idle" });
  expect(asked[1]?.signal.aborted).toBe(true);

  act(() => result.current.reset());
  expect(result.current.state).toEqual({ status: "idle" });
});

test("StrictMode stops nothing, and leaving the page does", async () => {
  const { asked, result, unmount } = start();

  act(() => result.current.ask(TOPIC));
  await rest();
  expect(asked[0]?.signal.aborted).toBe(false);

  const { ask } = result.current;

  unmount();
  await rest();
  expect(asked[0]?.signal.aborted).toBe(true);

  // A handler that was still waiting for something.
  ask(TOPIC);
  expect(asked).toHaveLength(1);
});

test("a question that a screen asks as soon as it is there is asked, also in StrictMode", async () => {
  const { answer, asked, muse } = createMockClient<typeof server>();

  const { result } = renderHook(
    () => {
      const fact = usePrompt("fact");
      const { ask } = fact;

      useEffect(() => ask(TOPIC), [ask]);

      return fact;
    },
    {
      wrapper: ({ children }) => (
        <MuseProvider muse={muse}>{children}</MuseProvider>
      ),
    },
  );

  await act(async () => answer("fact", { status: "done", data: MOON }));
  expect(result.current.state).toMatchObject({ status: "done" });
  // The second pass of StrictMode stops the first question.
  expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, false]);
});

test("another prompt starts from the beginning, and stops the old one", async () => {
  const { asked, muse } = createMockClient<typeof server>();
  let name: PromptName = "fact";

  const { rerender, result } = renderHook(() => usePrompt<PromptName>(name), {
    wrapper: ({ children }) => (
      <MuseProvider muse={muse}>{children}</MuseProvider>
    ),
  });

  act(() => result.current.ask(TOPIC));
  name = "poem";
  rerender();
  await rest();

  expect(result.current.state).toEqual({ status: "idle" });
  expect(asked[0]?.signal.aborted).toBe(true);
});

test("a page that is hidden stops the model, keeps what is done, and asks again when it is back", async () => {
  const { answer, asked, muse } = createMockClient<typeof server>();
  const seen: ReturnType<typeof usePrompt<"fact">>[] = [];

  const Fact = () => {
    seen.push(usePrompt("fact"));

    return null;
  };

  const root = createRoot(document.createElement("div"));

  const show = (mode: "visible" | "hidden") =>
    act(async () =>
      root.render(
        <MuseProvider muse={muse}>
          <Activity mode={mode}>
            <Fact />
          </Activity>
        </MuseProvider>,
      ),
    );

  await show("visible");
  act(() => seen.at(-1)?.ask(TOPIC));
  await act(async () => answer("fact", { status: "done", data: MOON }));

  await show("hidden");
  await show("visible");
  expect(seen.at(-1)?.state).toMatchObject({ status: "done" });

  act(() => seen.at(-1)?.ask(TOPIC));
  await show("hidden");
  expect(asked[1]?.signal.aborted).toBe(true);
  await act(async () => root.unmount());
});

test("a child that asks as soon as it is there is heard, also when the page was hidden", async () => {
  const { asked, muse } = createMockClient<typeof server>();

  const Child = ({ ask }: Pick<UsedPrompt<"fact">, "ask">) => {
    useEffect(() => ask(TOPIC), [ask]);

    return null;
  };

  const Page = () => <Child ask={usePrompt("fact").ask} />;
  const root = createRoot(document.createElement("div"));

  for (const mode of ["visible", "hidden", "visible"] satisfies Mode[]) {
    await act(async () =>
      root.render(
        <MuseProvider muse={muse}>
          <Activity mode={mode}>
            <Page />
          </Activity>
        </MuseProvider>,
      ),
    );
  }

  expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, false]);
  await act(async () => root.unmount());
});

test("the functions stay the same while the answer grows", () => {
  const { result, write } = start();
  const { ask, reset, stop } = result.current;

  act(() => ask(TOPIC));
  act(() => write("fact", { title: "Mo" }));

  expect(result.current).toEqual({
    ask,
    reset,
    stop,
    state: { status: "writing", partial: { title: "Mo" }, isRestarted: false },
  });
});

test("a server shows a page where nobody has asked", () => {
  const { muse } = createMockClient<typeof server>();
  const Fact = () => <p>{usePrompt("fact").state.status}</p>;

  expect(
    renderToString(
      <MuseProvider muse={muse}>
        <Fact />
      </MuseProvider>,
    ),
  ).toBe("<p>idle</p>");
});

test("`useMuse` gives the client, and without a provider it says so", () => {
  const { Wrapper, muse } = start();

  expect(renderHook(useMuse, { wrapper: Wrapper }).result.current).toBe(muse);

  vi.spyOn(console, "error").mockReturnValue();
  expect(() => renderHook(() => usePrompt("fact"))).toThrow("<MuseProvider");
});

test("a client that was made by hand and lacks a prompt says so", () => {
  const { muse } = createMockClient<typeof server>();
  const own = { ...muse, stream: { ...muse.stream } };

  vi.spyOn(console, "error").mockReturnValue();

  expect(() =>
    renderHook(() => usePrompt("fact"), {
      wrapper: ({ children }) => (
        <MuseProvider muse={own}>{children}</MuseProvider>
      ),
    }),
  ).toThrow('no prompt "fact"');
});
