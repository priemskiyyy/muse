// What an app downloads, in bytes with gzip. A limit is a little more than it is today, so that nobody makes it heavy without noticing.
export const sizes = {
  "the core": {
    code: 'export { Muse, prompt } from "@priemskiyyy/muse";',
    limit: 10_500,
  },
  "only a prompt": {
    code: 'export { prompt, say, untrusted } from "@priemskiyyy/muse";',
    limit: 200,
  },
  "the client": {
    code: 'export { createClient } from "@priemskiyyy/muse/client";',
    limit: 1_800,
  },
  "the client with React": {
    code: [
      'export { createClient } from "@priemskiyyy/muse/client";',
      'export { MuseProvider, useMuse, usePrompt } from "@priemskiyyy/muse-react";',
    ].join("\n"),
    limit: 2_300,
  },
};
