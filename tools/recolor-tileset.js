import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const TILESETS_FOLDER = 'public/assets/tilesets';
const RECIPES_FILE = 'tools/tileset-variants.json';
const TILE_SIZE = 16;
const COLUMNS = 8;
const CHANNELS = 4;
const FULL_TURN = 360;
const HUE_SECTOR = 60;
const MAX_CHANNEL = 255;
const MIN_TINTED_SATURATION = 0.08;

function rgbToHsl(red, green, blue) {
  const [r, g, b] = [red, green, blue].map((channel) => channel / MAX_CHANNEL);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const chroma = max - min;
  if (chroma === 0) return { hue: 0, saturation: 0, lightness };
  const saturation = chroma / (1 - Math.abs(2 * lightness - 1));
  return { hue: hueOf(r, g, b, max, chroma), saturation, lightness };
}

function hueOf(r, g, b, max, chroma) {
  if (max === r) return (HUE_SECTOR * (((g - b) / chroma) % 6) + FULL_TURN) % FULL_TURN;
  if (max === g) return HUE_SECTOR * ((b - r) / chroma + 2);
  return HUE_SECTOR * ((r - g) / chroma + 4);
}

function hslToRgb({ hue, saturation, lightness }) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const sector = hue / HUE_SECTOR;
  const second = chroma * (1 - Math.abs((sector % 2) - 1));
  const base = [
    [chroma, second, 0],
    [second, chroma, 0],
    [0, chroma, second],
    [0, second, chroma],
    [second, 0, chroma],
    [chroma, 0, second],
  ][Math.floor(sector) % 6];
  const offset = lightness - chroma / 2;
  return base.map((channel) => Math.round((channel + offset) * MAX_CHANNEL));
}

function clampUnit(value) {
  return Math.min(1, Math.max(0, value));
}

function isInHueRange(color, hueRange) {
  if (!hueRange) return true;
  const [from, to] = hueRange;
  return color.saturation >= MIN_TINTED_SATURATION && color.hue >= from && color.hue <= to;
}

function recolor(color, { accent, ...recipe }) {
  if (accent && isInHueRange(color, accent.hueRange)) return recolor(color, accent);
  if (!isInHueRange(color, recipe.hueRange)) return color;
  const hue = recipe.hueSet ?? (color.hue + (recipe.hueShift ?? 0) + FULL_TURN) % FULL_TURN;
  const saturation = recipe.saturationSet ?? color.saturation * (recipe.saturationScale ?? 1);
  const lightness = color.lightness * (recipe.lightnessScale ?? 1);
  return { hue, saturation: clampUnit(saturation), lightness: clampUnit(lightness) };
}

function pieceAt(image, pixelIndex) {
  const x = pixelIndex % image.width;
  const y = Math.floor(pixelIndex / image.width);
  return Math.floor(y / TILE_SIZE) * COLUMNS + Math.floor(x / TILE_SIZE);
}

function createVariant(base, recipe, keptPieces) {
  const image = PNG.sync.read(PNG.sync.write(base));
  for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
    const offset = pixel * CHANNELS;
    if (image.data[offset + 3] === 0 || keptPieces.includes(pieceAt(image, pixel))) continue;
    const color = rgbToHsl(image.data[offset], image.data[offset + 1], image.data[offset + 2]);
    hslToRgb(recolor(color, recipe)).forEach((channel, index) => {
      image.data[offset + index] = channel;
    });
  }
  return image;
}

function tearRows(image, { everyRows, shift }, keptPieces) {
  const torn = PNG.sync.read(PNG.sync.write(image));
  for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
    const x = pixel % image.width;
    const y = Math.floor(pixel / image.width);
    const piece = pieceAt(image, pixel);
    if (keptPieces.includes(piece) || (y + piece) % everyRows !== 0) continue;
    const tileX = x - (x % TILE_SIZE);
    const source = (y * image.width + tileX + ((x + shift) % TILE_SIZE)) * CHANNELS;
    image.data.copy(torn.data, pixel * CHANNELS, source, source + CHANNELS);
  }
  return torn;
}

function readTileset(name) {
  return PNG.sync.read(fs.readFileSync(path.join(TILESETS_FOLDER, `${name}.png`)));
}

function main() {
  const { keptPieces, variants } = JSON.parse(fs.readFileSync(RECIPES_FILE, 'utf8'));
  for (const recipe of variants) {
    const colored = createVariant(readTileset(recipe.base), recipe, keptPieces);
    const image = recipe.tear ? tearRows(colored, recipe.tear, keptPieces) : colored;
    fs.writeFileSync(path.join(TILESETS_FOLDER, `${recipe.name}.png`), PNG.sync.write(image));
    console.log(`${recipe.name}.png from ${recipe.base}.png`);
  }
}

main();
