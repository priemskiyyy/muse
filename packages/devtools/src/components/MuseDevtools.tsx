"use client";

import { useCallback } from "react";
import type { MuseDevtoolsOptions } from "src/types/MuseDevtoolsOptions";
import { MuseDevtools as Devtools } from "src/utils/MuseDevtools";

/**
 * The panel, for React. It renders an empty element, also on a server.
 *
 * @example
 * ```tsx
 * {import.meta.env.DEV ? <MuseDevtools url="/muse-devtools" /> : null}
 * ```
 */
export const MuseDevtools = ({ muse, url }: MuseDevtoolsOptions) => {
  const mount = useCallback(
    (host: HTMLDivElement) => {
      const devtools = new Devtools(url === undefined ? { muse } : { url });

      devtools.mount(host);

      return devtools.unmount;
    },
    [muse, url],
  );

  return <div ref={mount} />;
};
