#!/usr/bin/env node
import { createTerminal } from "src/utils/internal/createTerminal";
import { runCli } from "src/utils/runCli";

const { stderr, stdin, stdout } = process;

// Whoever reads may have seen enough, as `muse cost | head` has. The command still ends with its own code.
stdout.on("error", (error: Error) => {
  if (!("code" in error) || error.code !== "EPIPE") {
    throw error;
  }
});

const terminal = createTerminal(process.cwd(), {
  input: stdin,
  output: stdout,
  problems: stderr,
  isAttended: stdin.isTTY,
});

const code = await runCli(process.argv.slice(2), terminal);

// A client that nobody closes keeps its connections open, and they would keep the process.
stdout.write("", () => {
  process.exit(code);
});
