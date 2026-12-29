// TS2345 a client has to know its server
import { createClient } from "@priemskiyyy/muse/client";

export const slip = createClient({ url: "/muse" });
