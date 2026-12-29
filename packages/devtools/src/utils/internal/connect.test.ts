import { createDiagnostic } from "src/testing/openPanel.fixture";
import { connect } from "src/utils/internal/connect";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

/** The line of a browser, as far as we use it. */
class Line extends EventTarget {
  static CLOSED = 2;
  static lines: Line[] = [];
  readyState = 1;
  url;

  constructor(url: string) {
    super();
    this.url = url;
    Line.lines.push(this);
  }

  close() {
    this.readyState = Line.CLOSED;
  }

  say(data: unknown) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }

  beat() {
    this.dispatchEvent(new MessageEvent("beat", { data: "still here" }));
  }

  break(isForGood: boolean) {
    this.readyState = isForGood ? Line.CLOSED : 0;
    this.dispatchEvent(new Event("error"));
  }
}

beforeEach(() => {
  Line.lines = [];
  vi.useFakeTimers();
  vi.stubGlobal("EventSource", Line);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const open = () => {
  const source = connect("/devtools");
  const listener = vi.fn();
  const leave = source.subscribe(listener);

  return { source, listener, leave };
};

const LIST = [createDiagnostic()];

test("the line is there while somebody listens", () => {
  const source = connect("/devtools");

  expect(Line.lines).toEqual([]);
  expect(source.get()).toEqual({ list: [], line: "opening" });

  const leave = source.subscribe(() => {});

  expect(Line.lines).toMatchObject([{ url: "/devtools", readyState: 1 }]);
  leave();
  expect(Line.lines).toMatchObject([{ readyState: Line.CLOSED }]);
});

test("whoever comes back reads that it connects, and not how it was", () => {
  const { leave, source } = open();

  Line.lines[0]?.say(JSON.stringify(LIST));
  leave();
  source.subscribe(() => {});

  expect(source.get()).toEqual({ list: LIST, line: "opening" });
});

test("what comes is shown, and what somebody else says is not", () => {
  const { listener, source } = open();
  const [line] = Line.lines;

  line?.say(JSON.stringify(LIST));
  expect(source.get()).toEqual({ list: LIST, line: "open" });
  expect(listener).toHaveBeenCalledTimes(1);

  for (const strange of [
    "no JSON",
    "{}",
    "[1]",
    "[null]",
    '[{"at":1}]',
    JSON.stringify([{ ...LIST[0], attempts: null }]),
    new Blob([]),
  ]) {
    line?.say(strange);
  }

  expect(source.get()).toEqual({ list: LIST, line: "open" });
  expect(listener).toHaveBeenCalledTimes(1);
});

test("a line that broke is lost, and the browser opens it again itself", () => {
  const { source } = open();
  const [line] = Line.lines;

  line?.say(JSON.stringify(LIST));
  line?.break(false);
  expect(source.get()).toEqual({ list: LIST, line: "lost" });

  vi.advanceTimersByTime(60_000);
  expect(Line.lines).toHaveLength(1);

  line?.say("[]");
  expect(source.get()).toEqual({ list: [], line: "open" });
});

test("a server that is not there yet is asked again, until nobody listens", () => {
  const { leave, source } = open();

  Line.lines.at(-1)?.break(true);
  expect(source.get().line).toBe("lost");
  vi.advanceTimersByTime(2_000);
  expect(Line.lines).toHaveLength(2);

  Line.lines.at(-1)?.say("[]");
  expect(source.get().line).toBe("open");

  Line.lines.at(-1)?.break(true);
  leave();
  vi.advanceTimersByTime(60_000);
  expect(Line.lines).toHaveLength(2);
});

test("a line that is open and silent is opened again, and one that beats is not", () => {
  const { leave, source } = open();
  const [line] = Line.lines;

  line?.say(JSON.stringify(LIST));

  for (const speak of [() => line?.say("[]"), () => line?.beat()]) {
    vi.advanceTimersByTime(44_999);
    speak();
  }

  vi.advanceTimersByTime(44_999);
  expect(source.get().line).toBe("open");
  expect(Line.lines).toHaveLength(1);

  vi.advanceTimersByTime(1);
  expect(source.get().line).toBe("lost");
  expect(Line.lines).toMatchObject([
    { readyState: Line.CLOSED },
    { readyState: 1 },
  ]);

  // The new one is watched as well, as soon as it speaks.
  Line.lines[1]?.say("[]");
  expect(source.get()).toEqual({ list: [], line: "open" });
  vi.advanceTimersByTime(45_000);
  expect(Line.lines).toHaveLength(3);

  leave();
  expect(vi.getTimerCount()).toBe(0);
});

test("a line that the browser opens again itself is not opened twice", () => {
  const { leave } = open();

  Line.lines[0]?.break(false);
  vi.advanceTimersByTime(60_000);
  expect(Line.lines).toHaveLength(1);
  leave();
  expect(vi.getTimerCount()).toBe(0);
});
