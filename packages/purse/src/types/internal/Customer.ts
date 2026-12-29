import type { Balance } from "@priemskiyyy/purse";

/** What is used of a balance that pays for good answers only. */
export type Customer = Pick<Balance, "charge" | "hold" | "release">;
