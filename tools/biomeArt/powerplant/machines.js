import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { ballLight, eachPixel, groundShadow, hash, toneAt } from '../brush.js';
import { PLANT } from './palette.js';

const { steel, copper, amber, volt, ink, shadow, ready, alarm } = PLANT;
const SHADOW = { color: shadow, alpha: 110 };
const TURN = Math.PI * 2;
const BLADES = 8;

export function paintDrum(canvas, { x, y, width, height }, ramp, seams = 0) {
  eachPixel({ x, y, width, height }, (px, py, column, row) => {
    const across = (column + 0.5) / width;
    const gloss = across > 0.18 && across < 0.32 ? 0.22 : 0;
    const seam = seams > 0 && row % seams === seams - 1 ? -0.3 : 0;
    canvas.set(px, py, toneAt(ramp, 0.78 - Math.abs(across - 0.3) * 0.95 + gloss + seam));
  });
}

function paintBall(canvas, { x, y, radius }, ramp) {
  eachPixel({ width: canvas.width, height: canvas.height }, (px, py) => {
    const light = ballLight(px + 0.5 - x, py + 0.5 - y, radius);
    if (light !== null) canvas.set(px, py, toneAt(ramp, light));
  });
}

function paintArc(canvas, from, to, seed) {
  const joints = 4;
  let last = from;
  for (let joint = 1; joint <= joints; joint += 1) {
    const share = joint / joints;
    const wobble = joint === joints ? 0 : (hash(joint, seed, 231) - 0.5) * 9;
    const next = {
      x: Math.round(from.x + (to.x - from.x) * share + wobble),
      y: Math.round(from.y + (to.y - from.y) * share + wobble / 2),
    };
    line(canvas, last, next, volt[joint % 2 === 0 ? 3 : 4]);
    last = next;
  }
}

const ARCS = [
  [
    { x: 24, y: 12 },
    { x: 4, y: 26 },
  ],
  [
    { x: 24, y: 12 },
    { x: 45, y: 20 },
  ],
  [
    { x: 24, y: 12 },
    { x: 41, y: 33 },
  ],
  [
    { x: 24, y: 12 },
    { x: 7, y: 8 },
  ],
];

export function drawCoil(frame) {
  const canvas = createCanvas(48, 60);
  paintDrum(canvas, { x: 9, y: 46, width: 30, height: 10 }, steel, 5);
  paintDrum(canvas, { x: 12, y: 42, width: 24, height: 5 }, steel.slice(1));
  paintDrum(canvas, { x: 16, y: 20, width: 16, height: 22 }, copper, 3);
  paintDrum(canvas, { x: 13, y: 38, width: 22, height: 3 }, steel);
  paintDrum(canvas, { x: 13, y: 19, width: 22, height: 3 }, steel);
  paintBall(canvas, { x: 24, y: 12, radius: 8 }, steel.slice(1));
  outline(canvas, ink);
  [15, 23, 31].forEach((x, index) =>
    fillRect(canvas, { x, y: 50, width: 3, height: 2 }, index === frame % 3 ? volt[3] : volt[1]),
  );
  const [from, to] = ARCS[frame];
  paintArc(canvas, from, to, frame);
  canvas.set(22, 8, volt[4]);
  groundShadow(canvas, { x: 26, y: 54, radiusX: 21, radiusY: 5 }, SHADOW);
  return canvas;
}

function bladeTone(dx, dy, frame) {
  const angle = Math.atan2(dy, dx) + (TURN * frame) / (BLADES * 4);
  const reach = Math.hypot(dx, dy);
  const phase = (((angle + reach * 0.07) / TURN) * BLADES + BLADES * 2) % 1;
  return toneAt(steel, 0.25 + phase * 0.75);
}

function paintTurbine(canvas, { x, y, radius }, frame) {
  fillEllipse(canvas, { x, y, radiusX: radius + 3 }, (px, py, nx, ny) =>
    canvas.set(px, py, toneAt(amber.slice(0, 4), 0.55 - (nx + ny) * 0.4)),
  );
  fillEllipse(canvas, { x, y, radiusX: radius + 1 }, (px, py) => canvas.set(px, py, ink));
  fillEllipse(canvas, { x, y, radiusX: radius }, (px, py) =>
    canvas.set(px, py, bladeTone(px - x, py - y, frame)),
  );
  fillEllipse(canvas, { x, y, radiusX: 4 }, (px, py) => canvas.set(px, py, volt[2]));
  fillEllipse(canvas, { x, y, radiusX: 2 }, (px, py) => canvas.set(px, py, volt[4]));
}

export function drawGenerator(frame) {
  const canvas = createCanvas(56, 64);
  paintDrum(canvas, { x: 40, y: 2, width: 8, height: 12 }, steel, 4);
  paintDrum(canvas, { x: 8, y: 4, width: 8, height: 10 }, steel, 4);
  eachPixel({ x: 4, y: 12, width: 48, height: 46 }, (x, y, column, row) => {
    const isTop = row < 9;
    const level = isTop ? 0.82 - (column / 48) * 0.18 : 0.52 - (row / 46) * 0.25;
    canvas.set(x, y, toneAt(steel, level));
  });
  fillRect(canvas, { x: 4, y: 20, width: 48, height: 1 }, steel[5]);
  fillRect(canvas, { x: 4, y: 53, width: 48, height: 5 }, steel[0]);
  paintTurbine(canvas, { x: 28, y: 38, radius: 13 }, frame);
  [7, 47].forEach((x) =>
    [23, 49].forEach((y) => fillRect(canvas, { x, y, width: 2, height: 2 }, steel[5])),
  );
  [16, 22, 28, 34].forEach((x, index) =>
    fillRect(canvas, { x, y: 15, width: 4, height: 2 }, index === frame ? ready : steel[2]),
  );
  outline(canvas, ink);
  groundShadow(canvas, { x: 30, y: 57, radiusX: 26, radiusY: 6 }, SHADOW);
  return canvas;
}

export function drawConsole(frame) {
  const canvas = createCanvas(36, 30);
  fillRect(canvas, { x: 2, y: 4, width: 32, height: 14 }, steel[2]);
  fillRect(canvas, { x: 2, y: 4, width: 32, height: 1 }, steel[5]);
  fillRect(canvas, { x: 2, y: 18, width: 32, height: 10 }, steel[1]);
  fillRect(canvas, { x: 1, y: 17, width: 34, height: 4 }, steel[4]);
  fillRect(canvas, { x: 1, y: 17, width: 34, height: 1 }, steel[5]);
  [5, 19].forEach((x, screen) => {
    fillRect(canvas, { x, y: 7, width: 12, height: 8 }, volt[0]);
    for (let step = 0; step < 10; step += 1) {
      const wave = Math.round(Math.sin(((step + frame * 2.5 + screen * 3) / 10) * TURN) * 2.4);
      canvas.set(x + 1 + step, 11 + wave, volt[3]);
    }
  });
  for (let key = 0; key < 7; key += 1) {
    const isLit = hash(key, frame, 241) > 0.5;
    const color = key % 3 === 0 ? alarm : key % 3 === 1 ? ready : amber[3];
    fillRect(canvas, { x: 5 + key * 4, y: 23, width: 2, height: 2 }, isLit ? color : steel[0]);
  }
  outline(canvas, ink);
  return canvas;
}

export function drawBarrel() {
  const canvas = createCanvas(16, 16);
  paintDrum(canvas, { x: 3, y: 2, width: 10, height: 12 }, amber.slice(0, 4));
  fillRect(canvas, { x: 3, y: 2, width: 10, height: 2 }, amber[3]);
  fillRect(canvas, { x: 5, y: 2, width: 6, height: 1 }, amber[4]);
  [5, 11].forEach((y) => fillRect(canvas, { x: 3, y, width: 10, height: 1 }, amber[0]));
  const bolt = [
    [8, 6],
    [7, 7],
    [8, 7],
    [9, 7],
    [8, 8],
    [7, 9],
  ];
  bolt.forEach(([x, y]) => canvas.set(x, y, ink));
  return outline(canvas, ink);
}
