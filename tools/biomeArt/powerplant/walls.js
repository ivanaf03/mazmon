import { createCanvas, fillRect } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { FRAME_SIZE, splitFrame } from '../roomFrame.js';
import { paintStripes } from './ground.js';
import { PLANT } from './palette.js';

const { width, height } = FRAME_SIZE;
const { steel, copper, volt, ink, amber } = PLANT;
const TILE = 16;
const PANEL = 48;
const POST = 6;

function paintPipe(canvas, { x, y, length, thickness, isUpright }, ramp) {
  const area = isUpright
    ? { x, y, width: thickness, height: length }
    : { x, y, width: length, height: thickness };
  eachPixel(area, (px, py, column, row) => {
    const across = (isUpright ? column : row) / (thickness - 1);
    canvas.set(px, py, toneAt(ramp, 0.9 - across * 0.85));
  });
}

function paintClamps(canvas, { x, y, length, thickness, isUpright }) {
  for (let along = 20; along < length; along += 62) {
    const area = isUpright
      ? { x: x - 1, y: y + along, width: thickness + 2, height: 4 }
      : { x: x + along, y: y - 1, width: 4, height: thickness + 2 };
    fillRect(canvas, area, ink);
    const inner = isUpright
      ? { ...area, y: area.y + 1, height: 2 }
      : { ...area, x: area.x + 1, width: 2 };
    fillRect(canvas, inner, steel[4]);
  }
}

function paintPanels(canvas) {
  eachPixel({ x: 0, y: TILE, width, height: TILE }, (x, y, column, row) => {
    const seam = column % PANEL;
    const stain = hash(Math.floor(column / 3), 0, 251) > 0.86 && row > 4 ? -0.1 : 0;
    const level = 0.62 - row * 0.02 + stain + (seam === 1 ? 0.2 : 0);
    canvas.set(x, y, seam === 0 ? ink : toneAt(steel, level));
  });
  for (let x = 0; x < width; x += PANEL) {
    [4, PANEL - 5].forEach((dx) =>
      [19, 27].forEach((y) => fillRect(canvas, { x: x + dx, y, width: 1, height: 1 }, steel[5])),
    );
    for (let slit = 0; slit < 3; slit += 1) {
      fillRect(canvas, { x: x + 18, y: 20 + slit * 3, width: 12, height: 1 }, ink);
      fillRect(canvas, { x: x + 18, y: 21 + slit * 3, width: 12, height: 1 }, steel[4]);
    }
  }
  fillRect(canvas, { x: 0, y: 30, width, height: 1 }, volt[1]);
  fillRect(canvas, { x: 0, y: 31, width, height: 1 }, ink);
}

function paintRim(canvas, area, litSide) {
  fillRect(canvas, area, steel[1]);
  eachPixel(area, (x, y) => {
    if (hash(Math.floor(x / 4), Math.floor(y / 4), 252) > 0.8) canvas.set(x, y, steel[2]);
  });
  const { x, y } = area;
  const edges = {
    top: [
      { x, y, width: area.width, height: 1 },
      { x, y: y + 1, width: area.width, height: 1 },
    ],
    left: [
      { x, y, width: 1, height: area.height },
      { x: x + 1, y, width: 1, height: area.height },
    ],
    right: [
      { x: x + area.width - 1, y, width: 1, height: area.height },
      { x: x + area.width - 2, y, width: 1, height: area.height },
    ],
  };
  const [outer, inner] = edges[litSide] ?? [];
  if (!outer) return;
  fillRect(canvas, outer, ink);
  fillRect(canvas, inner, steel[4]);
}

function paintPosts(canvas, side, gap) {
  const isVertical = side === 'north' || side === 'south';
  const spots = isVertical
    ? [gap.x - POST, gap.x + gap.width].map((x) => ({
        x,
        y: side === 'north' ? TILE : height - TILE,
        width: POST,
        height: TILE,
      }))
    : [gap.y - POST, gap.y + gap.height].map((y) => ({
        x: side === 'west' ? 0 : width - TILE,
        y,
        width: TILE,
        height: POST,
      }));
  spots.forEach((post) => {
    fillRect(canvas, post, ink);
    const inner = { x: post.x + 1, y: post.y + 1, width: post.width - 2, height: post.height - 2 };
    paintStripes(canvas, inner);
    fillRect(canvas, isVertical ? { ...inner, height: 1 } : { ...inner, width: 1 }, amber[4]);
  });
}

export function drawPlantFrame() {
  const canvas = createCanvas(width, height);
  paintRim(canvas, { x: 0, y: 0, width, height: TILE });
  paintPanels(canvas);
  paintRim(canvas, { x: 0, y: TILE, width: TILE, height: height - TILE }, 'right');
  paintRim(canvas, { x: width - TILE, y: TILE, width: TILE, height: height - TILE }, 'left');
  paintRim(canvas, { x: 0, y: height - TILE, width, height: TILE }, 'top');
  const pipes = [
    [{ x: 0, y: 2, length: width, thickness: 6 }, copper],
    [{ x: 0, y: 10, length: width, thickness: 4 }, steel],
    [{ x: 3, y: 0, length: height, thickness: 6, isUpright: true }, copper],
    [{ x: width - 9, y: 0, length: height, thickness: 6, isUpright: true }, copper],
    [{ x: 0, y: height - 9, length: width, thickness: 6 }, copper],
  ];
  pipes.forEach(([pipe, ramp]) => {
    paintPipe(canvas, pipe, ramp);
    paintClamps(canvas, pipe);
  });
  return splitFrame(canvas, paintPosts);
}

export function drawBulkhead() {
  const canvas = createCanvas(TILE, TILE);
  fillRect(canvas, { x: 0, y: 0, width: TILE, height: TILE }, steel[1]);
  fillRect(canvas, { x: 0, y: 0, width: TILE, height: 1 }, steel[3]);
  fillRect(canvas, { x: 0, y: 0, width: 1, height: TILE }, steel[3]);
  fillRect(canvas, { x: 0, y: 15, width: TILE, height: 1 }, ink);
  fillRect(canvas, { x: 15, y: 0, width: 1, height: TILE }, ink);
  return canvas;
}
