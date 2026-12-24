import { crc32, deflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_PALETTE_SIZE = 256;
const BIT_DEPTH = 8;
const INDEXED_COLOR_TYPE = 3;
const NO_FILTER = 0;
const TRANSPARENT = 0;
const DEFLATE_LEVEL = 9;

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function colorAt(data, pixel) {
  const color = data.readUInt32BE(pixel * 4);
  return (color & 0xff) === 0 ? TRANSPARENT : color;
}

function buildPalette(image) {
  const palette = new Map([[TRANSPARENT, 0]]);
  for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
    const color = colorAt(image.data, pixel);
    if (!palette.has(color)) palette.set(color, palette.size);
    if (palette.size > MAX_PALETTE_SIZE) return null;
  }
  return palette;
}

function indexRows(image, palette) {
  const rowLength = image.width + 1;
  const rows = Buffer.alloc(rowLength * image.height);
  for (let y = 0; y < image.height; y += 1) {
    rows[y * rowLength] = NO_FILTER;
    for (let x = 0; x < image.width; x += 1) {
      rows[y * rowLength + 1 + x] = palette.get(colorAt(image.data, y * image.width + x));
    }
  }
  return rows;
}

function paletteChunks(palette) {
  const colors = [...palette.keys()];
  const rgb = Buffer.from(
    colors.flatMap((color) => [color >>> 24, (color >>> 16) & 0xff, (color >>> 8) & 0xff]),
  );
  const alpha = Buffer.from(colors.map((color) => color & 0xff));
  return [chunk('PLTE', rgb), chunk('tRNS', alpha)];
}

export function encodeIndexedPng(image) {
  const palette = buildPalette(image);
  if (!palette) return null;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header.set([BIT_DEPTH, INDEXED_COLOR_TYPE, 0, 0, 0], 8);
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    ...paletteChunks(palette),
    chunk('IDAT', deflateSync(indexRows(image, palette), { level: DEFLATE_LEVEL })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
