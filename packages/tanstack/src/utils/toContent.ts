import type { PlainPart } from "@priemskiyyy/muse";
import type { ContentPart } from "@tanstack/ai";

/** `data:image/png;base64,iVBORw0KGgo=`. Some providers take a picture like that only in two pieces. */
const DATA = /^data:([^;,]+);base64,(.*)$/s;

export const toContent = (part: PlainPart): ContentPart => {
  if (part.type === "text") {
    return { type: "text", content: part.text };
  }

  const [, mimeType, value] = DATA.exec(part.url) ?? [];

  if (mimeType === undefined || value === undefined) {
    return { type: "image", source: { type: "url", value: part.url } };
  }

  return { type: "image", source: { type: "data", value, mimeType } };
};
