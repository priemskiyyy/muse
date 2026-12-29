import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("server.fixture.ts", import.meta.url));

const SOURCES = new URL(
  "../../../../scripts/resolve-sources.mjs",
  import.meta.url,
).href;

/** Starts `server.fixture.ts` in a process of its own. */
export const startServer = (env: { [name: string]: string }) => {
  const child = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--import", SOURCES, SERVER],
    { env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "inherit"] },
  );

  const written: string[] = [];

  child.stdout.on("data", (text: Buffer) => {
    written.push(text.toString());
  });

  return {
    /** The lines that it has written so far. */
    read: () => written.join("").trim().split("\n"),
    /** Lets it ask. Until then it waits. */
    go: () => child.stdin.write("go"),
    kill: () => child.kill("SIGKILL"),
    ended: new Promise<number | null>((resolve) => {
      child.on("close", resolve);
    }),
  };
};
