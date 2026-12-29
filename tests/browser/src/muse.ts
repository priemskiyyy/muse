import { createClient } from "@priemskiyyy/muse/client";
import type { server } from "src/server";

export const muse = createClient<typeof server>({ url: "/muse" });

declare module "@priemskiyyy/muse-react" {
  interface Register {
    muse: typeof muse;
  }
}
