import { createClient } from "@priemskiyyy/muse/client";
import type { growing, keeping } from "example-server";
import { fetch } from "expo/fetch";

const given: unknown = process.env.EXPO_PUBLIC_MUSE;
const server = typeof given === "string" ? given : "http://localhost:3334";

const live = createClient<typeof growing>({ url: `${server}/muse`, fetch });
const kept = createClient<typeof keeping>({ url: `${server}/kept`, fetch });

/** Two routes of one server. A kept answer comes whole, so it has a route of its own. */
export const muse = {
  stream: {
    story: live.stream.story,
    broken: live.stream.broken,
    silent: live.stream.silent,
    kept: kept.stream.kept,
  },
};

declare module "@priemskiyyy/muse-react" {
  interface Register {
    muse: typeof muse;
  }
}
