import { ask } from "src/commands/ask";
import { attack } from "src/commands/attack";
import { cost } from "src/commands/cost";
import { evaluation } from "src/commands/evaluation";
import { record } from "src/commands/record";
import { stress } from "src/commands/stress";
import type { Command } from "src/types/internal/Command";

/** In the order of the help: first what asks real models, then what is free. */
export const COMMANDS = new Map<string, Command>(
  Object.entries({ ask, record, eval: evaluation, attack, stress, cost }),
);
