import { COMMANDS } from "src/commands/commands";

const describe = ({ about, usage }: { usage: string; about: string }) =>
  `muse ${usage}\n    ${about}`;

export const createHelp = () =>
  `${[...COMMANDS.values()].map(describe).join("\n\n")}

--json            for a program
--config <file>   when it is not muse.config.ts
--env <file>      what your app reads from its environment, such as .env

It ends with 0, with 1 when there is something to look at, and with 2 when it could not run.
It asks with the Muse of your app. Beside your package.json it needs a muse.config.ts:

    import { config } from "@priemskiyyy/muse-cli";
    import { muse, writeFact } from "./src/muse";

    export default config({
      muse,
      examples: { fact: [{ topic: "space" }, { topic: "moss" }] },
      measures: { fact: { short: ({ data }) => data.text.length <= 120 } },
      runs: { writeFact },
      good: { fact: { title: "Moon", text: "It drifts away." } },
    });
`;
