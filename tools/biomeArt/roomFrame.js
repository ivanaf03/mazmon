import { roomLayout } from '../../src/content/roomLayout.js';
import { createCanvas, paste } from '../capsuleArt/pixelCanvas.js';
import { eachPixel } from './brush.js';

const { tileSize, widthInTiles, heightInTiles, doors } = roomLayout;
const OVERHANG = 6;

export const FRAME_SIZE = { width: widthInTiles * tileSize, height: heightInTiles * tileSize };

function gapOf({ tiles, inward }) {
  const xs = tiles.map(({ x }) => x * tileSize);
  const ys = tiles.map(({ y }) => y * tileSize);
  const left = Math.min(...xs) + Math.min(0, inward.x) * OVERHANG;
  const top = Math.min(...ys) + Math.min(0, inward.y) * OVERHANG;
  return {
    x: left,
    y: top,
    width: Math.max(...xs) - Math.min(...xs) + tileSize + Math.abs(inward.x) * OVERHANG,
    height: Math.max(...ys) - Math.min(...ys) + tileSize + Math.abs(inward.y) * OVERHANG,
  };
}

export const DOOR_GAPS = Object.fromEntries(
  Object.entries(doors).map(([side, door]) => [side, gapOf(door)]),
);

function cutOut(source, { x, y, width, height }) {
  const piece = createCanvas(width, height);
  paste(piece, source, { x: -x, y: -y });
  return piece;
}

export function splitFrame(walls, paintPosts) {
  const plugs = Object.entries(DOOR_GAPS).map(([side, gap]) => ({
    side,
    x: gap.x,
    y: gap.y,
    canvas: cutOut(walls, gap),
  }));
  Object.values(DOOR_GAPS).forEach((gap) => eachPixel(gap, (x, y) => walls.clear(x, y)));
  Object.entries(DOOR_GAPS).forEach(([side, gap]) => paintPosts(walls, side, gap));
  return { walls, plugs };
}
