import type { CostLine } from "@priemskiyyy/muse";

/** The statement that writes a line of any day. */
export const insertCosts = ({
  attempts,
  day,
  micro,
  model,
  prompt,
  unknown,
}: CostLine) =>
  `insert into muse_costs (day, prompt, model, attempts, micro, unknown)
   values ('${day}', '${prompt}', '${model}', ${attempts}, ${micro}, ${unknown})`;
