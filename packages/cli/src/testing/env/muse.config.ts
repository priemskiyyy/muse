import { muse } from "src/testing/shop/app.fixture";
import { config } from "src/utils/config";

const { MUSE_KEY } = process.env;

if (MUSE_KEY === undefined) {
  throw new Error("MUSE_KEY is missing");
}

export default config({ muse });
