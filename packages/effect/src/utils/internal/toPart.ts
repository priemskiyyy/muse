import type { PlainPart } from "@priemskiyyy/muse";
import type { Prompt } from "effect/ai";

const DATA = /^data:([^;,]+);base64,(.*)$/s;

export const toPart = (part: PlainPart): Prompt.UserMessagePartEncoded => {
  if (part.type === "text") {
    return part;
  }

  const [, mediaType, data] = DATA.exec(part.url) ?? [];

  if (mediaType === undefined || data === undefined) {
    return { type: "file", mediaType: "image/*", data: new URL(part.url) };
  }

  return { type: "file", mediaType, data };
};
