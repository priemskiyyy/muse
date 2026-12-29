import { serve } from "@hono/node-server";
import type { Env, Hono } from "hono";
import { onTestFinished } from "vitest";

/** Puts an app behind a real port, until the test is over. */
export const listen = async <AppEnv extends Env>(app: Hono<AppEnv>) => {
  const port = await new Promise<number>((resolve) => {
    const server = serve({ fetch: app.fetch, port: 0 }, (info) =>
      resolve(info.port),
    );

    onTestFinished(() => {
      server.close();
    });
  });

  return `http://localhost:${port}`;
};
