/**
 * What a client needs of a `fetch`. The one of a browser and the one of `expo/fetch` fit.
 *
 * @example
 * ```ts
 * const fetchWithToken: ClientFetch = (url, options) =>
 *   fetch(url, { ...options, headers: { ...options.headers, authorization: `Bearer ${token}` } });
 * ```
 */
export type ClientFetch = (
  url: string,
  options: {
    method: "POST";
    headers: { [name: string]: string };
    body: string;
    signal: AbortSignal;
  },
) => Promise<{
  status: number;
  headers: { get: (name: string) => string | null };
  /** In pieces. The `fetch` of React Native itself has none, so an answer does not grow there. */
  body?: {
    getReader: () => {
      read: () => Promise<{
        done: boolean;
        value?: Uint8Array<ArrayBufferLike> | undefined;
      }>;
    };
  } | null;
  text: () => Promise<string>;
}>;
