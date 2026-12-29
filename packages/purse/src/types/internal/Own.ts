import type { Balance } from "@priemskiyyy/purse";

/** What is used of a balance that pays for everything. */
export type Own = Pick<Balance, "spend">;
