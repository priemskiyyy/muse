import { muse, writeFact } from "src/testing/shop/app.fixture";
import { config } from "src/utils/config";

export default config({
  muse,
  examples: { fact: [{ topic: "space" }, { topic: "moss" }] },
  measures: { fact: { short: ({ data }) => data.text.length <= 20 } },
  runs: { writeFact },
  good: { fact: { title: "Moon", text: "It drifts away." } },
});
