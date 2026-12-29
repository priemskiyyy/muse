import type { PlainPart } from "@priemskiyyy/muse";
import type { FilePart, TextPart } from "ai";

export const toContent = (part: PlainPart): TextPart | FilePart => {
  if (part.type === "text") {
    return part;
  }

  return { type: "file", mediaType: "image", data: part.url };
};
