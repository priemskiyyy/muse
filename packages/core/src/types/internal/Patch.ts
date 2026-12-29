/** What changed in a text: how much of the last one stays, and what comes after that. */
export type Patch = { keep: number; add: string };
