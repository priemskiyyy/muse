import { toHex } from "src/utils/internal/toHex";

/** A fingerprint. The store can tell two inputs apart by it, and nobody can read them there. */
export const toPrint = async (text: string) => {
  const bytes = new TextEncoder().encode(text);

  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
};
