import { Buffer } from "node:buffer";
import { crc32, deflateSync } from "node:zlib";

const SIDE = 64;

const toBytes = (number: number) => {
  const bytes = Buffer.alloc(4);

  bytes.writeUInt32BE(number);

  return bytes;
};

const createChunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);

  return Buffer.concat([toBytes(data.length), body, toBytes(crc32(body))]);
};

/** A PNG of one color, so that there is one right answer to what is on it. */
export const createPicture = (color: [number, number, number]) => {
  const pixels = Array.from({ length: SIDE }, () => color).flat();
  const line = Buffer.from([0, ...pixels]);

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    createChunk(
      "IHDR",
      // Eight bits for each of three colors.
      Buffer.concat([
        toBytes(SIDE),
        toBytes(SIDE),
        Buffer.from([8, 2, 0, 0, 0]),
      ]),
    ),
    createChunk(
      "IDAT",
      deflateSync(Buffer.concat(Array.from({ length: SIDE }, () => line))),
    ),
    createChunk("IEND", Buffer.alloc(0)),
  ]);

  return `data:image/png;base64,${png.toString("base64")}`;
};
