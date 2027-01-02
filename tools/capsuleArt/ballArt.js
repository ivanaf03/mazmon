import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import {
  BALL_FRAMES,
  BALL_KINDS,
  BALL_SIZE,
  LIGHT_SIZE,
  ballFrame,
} from '../../src/game/capsule/machineGeometry.js';
import { createCanvas, fillEllipse, litTone, outline, paste } from './pixelCanvas.js';

const CENTER_X = Math.floor(BALL_SIZE.width / 2);
const LIFT = 3;
const GAP_HALF_WIDTH = 3;
const GAP_ALPHA = 220;
const MARKS = {
  poke: [],
  great: [
    [-3, -3],
    [-3, -2],
    [3, -3],
    [3, -2],
  ],
  ultra: [
    [-3, -3],
    [-3, -2],
    [-2, -2],
    [3, -3],
    [3, -2],
    [2, -2],
  ],
  luxury: [
    [-1, -4],
    [0, -4],
    [1, -4],
  ],
  beast: [
    [-2, -3],
    [2, -3],
    [0, -4],
  ],
  master: [
    [-3, -2],
    [3, -2],
    [-1, -4],
    [1, -4],
  ],
};
const BUTTON_RING = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];
const LIGHT_BANDS = [
  { radius: 6, alpha: 200 },
  { radius: 11, alpha: 120 },
  { radius: 16, alpha: 60 },
  { radius: 22, alpha: 22 },
];
const DITHER_WIDTH = 1;

function paintHalf(canvas, { kind, centerY, isTop }) {
  const tones = isTop ? ART.ball.kinds[kind] : ART.ball.shell;
  const { radius } = BALL_SIZE;
  fillEllipse(canvas, { x: CENTER_X, y: centerY, radiusX: radius }, (x, y, nx, ny) => {
    const row = y - centerY;
    if (isTop ? row >= 0 : row < 0) return;
    canvas.set(x, y, row === 0 ? ART.ball.band : litTone(tones, nx, ny));
  });
  if (!isTop || !tones.mark) return;
  MARKS[kind].forEach(([dx, dy]) => canvas.set(CENTER_X + dx, centerY + dy, tones.mark));
}

function paintButton(canvas, centerY, state) {
  BUTTON_RING.forEach(([dx, dy]) => canvas.set(CENTER_X + dx, centerY + dy, ART.ball.band));
  canvas.set(CENTER_X, centerY, ART.ball.button[state]);
}

function paintGap(canvas, centerY) {
  for (let y = centerY - LIFT; y < centerY; y += 1) {
    for (let dx = -GAP_HALF_WIDTH; dx <= GAP_HALF_WIDTH; dx += 1)
      canvas.set(CENTER_X + dx, y, ART.light, GAP_ALPHA);
  }
}

export function drawBall(kind, state) {
  const canvas = createCanvas(BALL_SIZE.width, BALL_SIZE.height);
  const { centerY } = BALL_SIZE;
  const isOpen = state === 'open';
  paintHalf(canvas, { kind, centerY, isTop: false });
  if (isOpen) paintGap(canvas, centerY);
  paintHalf(canvas, { kind, centerY: isOpen ? centerY - LIFT : centerY, isTop: true });
  paintButton(canvas, centerY, state);
  return outline(canvas, ART.outline);
}

export function drawBallSheet() {
  const states = Object.keys(BALL_FRAMES);
  const sheet = createCanvas(BALL_SIZE.width * states.length, BALL_SIZE.height * BALL_KINDS.length);
  BALL_KINDS.forEach((kind) =>
    states.forEach((state) => {
      const frame = ballFrame(kind, state);
      paste(sheet, drawBall(kind, state), {
        x: (frame % states.length) * BALL_SIZE.width,
        y: Math.floor(frame / states.length) * BALL_SIZE.height,
      });
    }),
  );
  return sheet;
}

function bandAlpha(distance, x, y) {
  const band = LIGHT_BANDS.find(({ radius }) => distance <= radius);
  if (!band) return 0;
  const next = LIGHT_BANDS[LIGHT_BANDS.indexOf(band) + 1];
  const nearEdge = band.radius - distance < DITHER_WIDTH;
  if (nearEdge && next && (x + y) % 2 === 0) return next.alpha;
  return band.alpha;
}

export function drawLight() {
  const canvas = createCanvas(LIGHT_SIZE, LIGHT_SIZE);
  const center = LIGHT_SIZE / 2;
  fillEllipse(canvas, { x: center, y: center, radiusX: center - 1 }, (x, y) => {
    const alpha = bandAlpha(Math.hypot(x - center, y - center), x, y);
    if (alpha > 0) canvas.set(x, y, ART.light, alpha);
  });
  return canvas;
}
