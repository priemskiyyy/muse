const encoder = new TextEncoder();

/** A token is at least one byte, so there are never more tokens in a text than this. */
export const countBytes = (text: string) => encoder.encode(text).length;
