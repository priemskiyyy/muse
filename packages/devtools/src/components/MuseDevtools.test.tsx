// @vitest-environment jsdom
import { configure, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MuseDevtools } from "src/components/MuseDevtools";
import { createWatched } from "src/testing/openPanel.fixture";
import { afterEach, expect, test, vi } from "vitest";

configure({ reactStrictMode: true });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("it is there while the component is, and once", () => {
  const { count, muse } = createWatched();
  const { container, rerender, unmount } = render(<MuseDevtools muse={muse} />);
  const [host] = container.children;

  expect(host?.childElementCount).toBe(1);
  expect(count()).toBe(1);

  rerender(<MuseDevtools muse={muse} />);
  expect(count()).toBe(1);

  const other = createWatched();

  rerender(<MuseDevtools muse={other.muse} />);
  expect(host?.childElementCount).toBe(1);
  expect([count(), other.count()]).toEqual([0, 1]);

  unmount();
  expect(other.count()).toBe(0);
});

test("it opens a line to a server, and closes it", () => {
  const lines: { url: string; isOpen: boolean }[] = [];

  class Line extends EventTarget {
    #line;

    constructor(url: string) {
      super();
      this.#line = { url, isOpen: true };
      lines.push(this.#line);
    }

    close() {
      this.#line.isOpen = false;
    }
  }

  vi.stubGlobal("EventSource", Line);

  const { unmount } = render(<MuseDevtools url="/muse-devtools" />);

  expect(lines.filter(({ isOpen }) => isOpen)).toEqual([
    { url: "/muse-devtools", isOpen: true },
  ]);
  unmount();
  expect(lines.filter(({ isOpen }) => isOpen)).toEqual([]);
});

test("a server renders an empty place for it", () => {
  expect(renderToString(<MuseDevtools url="/muse-devtools" />)).toBe(
    "<div></div>",
  );
});
