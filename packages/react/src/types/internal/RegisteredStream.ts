import type { RegisteredClient } from "src/types/RegisteredClient";

/** How each prompt of the registered client is streamed. The input and the answer are both in it. */
export type RegisteredStream = RegisteredClient extends { stream: infer Stream }
  ? Stream
  : never;
