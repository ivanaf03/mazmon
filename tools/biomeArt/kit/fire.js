import { createCanvas, fillEllipse, fillRect, outline } from '../../capsuleArt/pixelCanvas.js';
import { hash } from '../brush.js';
import { castShadow } from './rock.js';

export const FLAME_FRAMES = 4;
export const FLAME = [0x9c2f1c, 0xd9541e, 0xf58a24, 0xfdc443, 0xfff3b0];
const TURN = Math.PI * 2;
const LAYERS = [
  { share: 1, tone: 1 },
  { share: 0.74, tone: 2 },
  { share: 0.5, tone: 3 },
  { share: 0.26, tone: 4 },
];

function tongueHalf(share, width) {
  const belly = Math.sin(Math.min(1, share * 1.6 + 0.35) * Math.PI * 0.62);
  return (width / 2) * belly * (1 - share) ** 0.65;
}

export function paintFlame(canvas, { x, y, width, height }, { frame, ramp = FLAME }) {
  const turn = (TURN * frame) / FLAME_FRAMES;
  LAYERS.forEach(({ share, tone }) => {
    const tall = height * share * (1 + Math.sin(turn + tone) * 0.1);
    for (let step = 0; step < tall; step += 1) {
      const at = step / tall;
      const half = tongueHalf(at, width * share);
      const sway = Math.sin(turn + at * 4 + tone * 0.4) * at * width * 0.16;
      for (let dx = -half; dx <= half; dx += 1) canvas.set(x + dx + sway, y - step, ramp[tone]);
    }
  });
  const spark = hash(frame, x, 401);
  canvas.set(x + (spark - 0.5) * width, y - height * (1.05 + spark * 0.2), ramp[3]);
}

export function paintGlow(canvas, { x, y, radius }, { color, frame = 0, alpha = 24 }) {
  const pulse = [0, 5, 2, 7][frame % 4];
  [1, 0.62].forEach((share) =>
    fillEllipse(canvas, { x, y, radiusX: Math.round(radius * share) }, (px, py) => {
      if (canvas.alphaAt(px, py) < 255) canvas.set(px, py, color, (alpha + pulse) / share);
    }),
  );
}

export function drawBrazier(frame, { metal, ink, ramp = FLAME }) {
  const canvas = createCanvas(32, 40);
  fillRect(canvas, { x: 14, y: 26, width: 4, height: 9 }, metal[1]);
  fillRect(canvas, { x: 14, y: 26, width: 1, height: 9 }, metal[3]);
  fillRect(canvas, { x: 10, y: 34, width: 12, height: 3 }, metal[1]);
  fillRect(canvas, { x: 10, y: 34, width: 12, height: 1 }, metal[3]);
  for (let row = 0; row < 6; row += 1) {
    const half = 8 - Math.floor(row * 0.9);
    fillRect(
      canvas,
      { x: 16 - half, y: 20 + row, width: half * 2, height: 1 },
      metal[row < 1 ? 4 : 2],
    );
    fillRect(canvas, { x: 16 + half - 3, y: 20 + row, width: 3, height: 1 }, metal[1]);
  }
  outline(canvas, ink);
  paintFlame(canvas, { x: 16, y: 21, width: 13, height: 16 }, { frame, ramp });
  paintGlow(canvas, { x: 16, y: 15, radius: 15 }, { color: ramp[2], frame });
  return canvas;
}

export function drawWallTorch(frame, { metal, ink, ramp = FLAME }) {
  const canvas = createCanvas(32, 36);
  fillRect(canvas, { x: 14, y: 17, width: 4, height: 9 }, metal[1]);
  fillRect(canvas, { x: 14, y: 17, width: 1, height: 9 }, metal[3]);
  fillRect(canvas, { x: 12, y: 15, width: 8, height: 3 }, metal[2]);
  fillRect(canvas, { x: 12, y: 15, width: 8, height: 1 }, metal[4]);
  outline(canvas, ink);
  paintFlame(canvas, { x: 16, y: 15, width: 9, height: 12 }, { frame, ramp });
  paintGlow(canvas, { x: 16, y: 13, radius: 15 }, { color: ramp[2], frame });
  return canvas;
}

export function drawCandles(frame, { wax, ink, ramp = FLAME, spots }) {
  const canvas = createCanvas(20, 24);
  spots.forEach(({ x, y, height }) => {
    fillRect(canvas, { x, y: y - height, width: 3, height }, wax[1]);
    fillRect(canvas, { x, y: y - height, width: 1, height }, wax[2]);
    fillRect(canvas, { x: x - 1, y: y - 1, width: 5, height: 1 }, wax[0]);
  });
  outline(canvas, ink);
  spots.forEach(({ x, y, height }, index) => {
    const size = { x: x + 1, y: y - height - 1, width: 3, height: 5 };
    paintFlame(canvas, size, { frame: (frame + index) % FLAME_FRAMES, ramp });
  });
  return castShadow(canvas, ink, { lift: 3, height: 2 });
}
