// What the core expects of the place where it runs, and nothing else. Node, Bun, Deno, Cloudflare Workers and browsers have all of it. `tsconfig.bare.json` compiles the core with only this.
declare class AbortSignal {
  aborted: boolean;
  addEventListener(
    type: "abort",
    listener: () => void,
    options?: { once?: boolean },
  ): void;
  removeEventListener(type: "abort", listener: () => void): void;
}
declare class AbortController {
  signal: AbortSignal;
  abort(): void;
}
declare class TextEncoder {
  encode(text: string): Uint8Array<ArrayBuffer>;
}
declare class TextDecoder {
  decode(bytes?: Uint8Array, options?: { stream?: boolean }): string;
}
// The client asks with it when it gets no other one. `src/server.ts` is not in here: it also needs `Request`, `Response` and `ReadableStream`.
declare function fetch(
  url: string,
  options: {
    method: string;
    headers: { [name: string]: string };
    body: string;
    signal: AbortSignal;
  },
): Promise<{
  ok: boolean;
  status: number;
  headers: { get: (name: string) => string | null };
  text: () => Promise<string>;
}>;
declare const crypto: {
  getRandomValues: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;
  subtle: {
    digest: (
      name: "SHA-256",
      bytes: Uint8Array<ArrayBuffer>,
    ) => Promise<ArrayBuffer>;
  };
};
declare function setTimeout(run: () => void, milliseconds: number): number;
declare function clearTimeout(timer: number): void;
declare function queueMicrotask(run: () => void): void;
