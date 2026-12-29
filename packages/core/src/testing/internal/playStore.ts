import { sleep } from "src/mock/internal/sleep";
import type { StoreMove } from "src/types/internal/StoreMove";
import type { Store } from "src/types/Store";

const play = async (store: Store, move: StoreMove) => {
  if (move.call === "keep") {
    return store.keep(move.with);
  }

  if (move.call === "drop") {
    return store.drop(move.with);
  }

  const taken = await store.take(move.with);

  if (move.with.lasts < 10) {
    await sleep(5);
  }

  if (taken.status === "running") {
    // Two stores have two clocks.
    return { status: "running" };
  }

  return taken;
};

/** Does everything in a row, on two servers in turn, and gives what came back from each of it. */
export const playStore = async (
  { berlin, tokyo }: { berlin: Store; tokyo: Store },
  moves: StoreMove[],
) => {
  const answers: unknown[] = [];

  for (const [index, move] of moves.entries()) {
    const store = index % 2 === 0 ? berlin : tokyo;

    answers.push((await play(store, move)) ?? null);
  }

  return answers;
};
