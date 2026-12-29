import { toHex } from "src/utils/internal/toHex";

/** A name that nobody else has, also not after a restart of the server. */
export const createId = () => toHex(crypto.getRandomValues(new Uint8Array(12)));
