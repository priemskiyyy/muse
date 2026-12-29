import type { ReactNode } from "react";
import type { RegisteredClient } from "src/types/RegisteredClient";

/**
 * What a `MuseProvider` needs.
 *
 * @example
 * ```tsx
 * const props: MuseProviderProps = { muse, children: <App /> };
 * ```
 */
export type MuseProviderProps = {
  muse: RegisteredClient;
  children?: ReactNode;
};
