import type { ClientFetch } from "src/types/ClientFetch";

/**
 * Where the server is, and how to reach it.
 *
 * @example
 * ```ts
 * const options: ClientOptions = { url: "https://api.example.com/muse", fetch: fetchWithToken };
 * ```
 */
export type ClientOptions = {
  /** Where the routes are, without the name of a prompt. */
  url: string;
  /** The default is the one of the platform. Give one of your own for a token, or `expo/fetch` on a phone. */
  fetch?: ClientFetch;
};
