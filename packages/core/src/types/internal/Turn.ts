import type { Named } from "src/types/internal/Named";
import type { PaymentName } from "src/types/internal/PaymentName";
import type { PlainPart } from "src/types/PlainPart";
import type { Toolkit } from "src/utils/internal/Toolkit";

/** The turn of one model to answer a question. */
export type Turn = Named & {
  /** Names the payment, so there is another one for every attempt. */
  id: PaymentName;
  say: PlainPart[];
  /** What it may cost at most, or `null` when nobody knows. */
  worst: number | null;
  kit: Toolkit | null;
};
