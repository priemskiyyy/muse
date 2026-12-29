import { serve } from "@hono/node-server";
import { app, muse } from "example-server";

// So that the first phone finds this one in the store.
await muse.ask.kept({}, { for: "the sea" });

serve({ fetch: app.fetch, hostname: "0.0.0.0", port: 3334 }, ({ port }) => {
  console.info(`The played model listens on port ${port} of this computer.`);
});
