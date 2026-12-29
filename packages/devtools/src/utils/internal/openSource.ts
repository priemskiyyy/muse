import type { Source } from "src/types/internal/Source";
import type { MuseDevtoolsOptions } from "src/types/MuseDevtoolsOptions";
import { connect } from "src/utils/internal/connect";

export const openSource = ({ muse, url }: MuseDevtoolsOptions): Source => {
  if (url !== undefined) {
    return connect(url);
  }

  const { get, subscribe } = muse.diagnostics;

  return { get: () => ({ list: get(), line: "here" }), subscribe };
};
