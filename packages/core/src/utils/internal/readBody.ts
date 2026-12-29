import { MuseError } from "src/utils/MuseError";

/**
 * What a stranger sent, or `null` when it is no JSON.
 *
 * It has to say that it is JSON. A page of somebody else can send a form with the cookies of your user, but for JSON the browser asks you first.
 */
export const readBody = async (
  request: Request,
): Promise<{ value: unknown } | null> => {
  const type = request.headers.get("content-type") ?? "";

  if (!/^application\/json\b/i.test(type)) {
    return null;
  }

  if (request.bodyUsed) {
    throw new MuseError(
      "bad input",
      "somebody has read the body of this request before. Give `request.clone()` to whoever reads it first.",
    );
  }

  try {
    const value: unknown = await request.json();

    return { value };
  } catch {
    return null;
  }
};
