// TS2345 nobody has registered a client, and the message says how
import { usePrompt } from "@priemskiyyy/muse-react";

export const Slip = () => <p>{usePrompt("fact").state.status}</p>;
