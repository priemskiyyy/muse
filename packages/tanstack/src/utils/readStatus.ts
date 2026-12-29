import { readField } from "src/utils/readField";

const isStatus = (value: unknown): value is number =>
  typeof value === "number" && value >= 400 && value < 600;

/** The adapter for Gemini has the status only in the text: `{"error":{"code":429}}`. */
const readText = (error: unknown) => {
  const [, code] =
    /"code":\s*(\d{3})\b/.exec(`${readField(error, "message")}`) ?? [];

  return Number(code);
};

/** The HTTP status in an error, wherever the adapter has put it. */
export const readStatus = (error: unknown) => {
  const places = [
    readField(error, "status"),
    readField(error, "code"),
    readText(error),
  ];

  return places.find(isStatus) ?? null;
};
