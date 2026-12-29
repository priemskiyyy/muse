import { openLine } from "src/utils/openLine";
import { expect, test, vi } from "vitest";

const open = () => {
  const next = vi.fn<typeof fetch>(async () => new Response());
  const line = openLine(new AbortController().signal);

  return {
    line,
    fetch: line.wrapFetch(next),
    getSignal: () => next.mock.lastCall?.[1]?.signal,
  };
};

test("a client that tries again after the end asks nobody", async () => {
  const { line, fetch, getSignal } = open();

  line.controller.abort();
  await fetch("https://provider.test");

  expect(getSignal()?.aborted).toBe(true);
});

test("a client that has given up already asks nobody, and says why", async () => {
  const { fetch, getSignal } = open();
  const client = new AbortController();
  const reason = new DOMException("Too slow", "TimeoutError");

  client.abort(reason);
  await fetch("https://provider.test", { signal: client.signal });

  expect(getSignal()?.reason).toBe(reason);
});

test("a client that gives up on its own ends only its request, and says why", async () => {
  const { line, fetch, getSignal } = open();
  const client = new AbortController();
  const reason = new DOMException("Too slow", "TimeoutError");

  await fetch("https://provider.test", { signal: client.signal });
  expect(getSignal()?.aborted).toBe(false);
  client.abort(reason);

  expect(getSignal()?.reason).toBe(reason);
  expect(line.controller.signal.aborted).toBe(false);
});
