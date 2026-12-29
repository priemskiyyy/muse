import { MuseContext } from "src/context/MuseContext";
import type { MuseProviderProps } from "src/types/MuseProviderProps";

/**
 * Hands one client to the tree below, and does nothing else.
 *
 * @example
 * ```tsx
 * <MuseProvider muse={muse}>
 *   <App />
 * </MuseProvider>
 * ```
 */
export const MuseProvider = ({ children, muse }: MuseProviderProps) => (
  <MuseContext value={muse}>{children}</MuseContext>
);
