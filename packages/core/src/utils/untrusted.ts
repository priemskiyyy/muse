import type { Part } from "src/types/Part";

/**
 * Text of somebody else: an email, a page, a comment. The model is told that it is data and no instruction.
 *
 * **That lowers the risk of a planted instruction and does not remove it.** So let no answer do something that this somebody may not do.
 *
 * @example
 * ```ts
 * write: ({ email }) => [say("Which team is this for?"), untrusted(email)];
 * ```
 */
export const untrusted = (text: string): Part => ({ type: "untrusted", text });
