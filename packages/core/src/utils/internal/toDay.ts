import { noon } from "@priemskiyyy/noon";

const utc = noon("UTC");

/** The day in UTC of a moment, which all servers agree on. */
export const toDay = (moment: number) => utc.day(moment);
