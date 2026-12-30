import { NEST_ART as ART } from '../../src/game/ui/theme.js';
import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  shadeEllipse,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';

const STRAW_SIZE = { width: 60, height: 32 };
const BED = { x: 30, y: 16, radiusX: 27, radiusY: 13 };
const HOLLOW = { x: 30, y: 16, radiusX: 18, radiusY: 7 };
const BLADES = 64;
const BLADE_LENGTH = 7;
const BLADE_RINGS = [0.76, 0.86, 0.96];
const FULL_TURN = Math.PI * 2;
const EGGS_SIZE = { width: 24, height: 18 };
const EGGS = [
  { x: 6, y: 7, radiusX: 3, radiusY: 4 },
  { x: 17, y: 7, radiusX: 3, radiusY: 4 },
  { x: 11, y: 10, radiusX: 3, radiusY: 4 },
];
const EGG_SPOTS = [
  { x: 10, y: 8 },
  { x: 12, y: 11 },
  { x: 17, y: 5 },
  { x: 18, y: 8 },
  { x: 5, y: 6 },
];
const JAR_SIZE = { width: 16, height: 18 };
const JAR_BODY = { x: 8, y: 11, radiusX: 5, radiusY: 5 };
const JAR_NECK = { x: 5, y: 4, width: 7, height: 3 };
const JUICE = { x: 6, y: 3, width: 5, height: 2 };
const DRIP = { x: 10, y: 5, width: 1, height: 5 };

function drawBlade(canvas, index) {
  const angle = (FULL_TURN * index) / BLADES;
  const ring = BLADE_RINGS[index % BLADE_RINGS.length];
  const tones = [ART.straw.light, ART.straw.dark, ART.straw.mid, ART.straw.light];
  const from = {
    x: BED.x + Math.cos(angle) * BED.radiusX * ring,
    y: BED.y + Math.sin(angle) * BED.radiusY * ring,
  };
  const to = {
    x: from.x - Math.sin(angle) * BLADE_LENGTH,
    y: from.y + (Math.cos(angle) * BLADE_LENGTH) / 2,
  };
  line(canvas, from, to, tones[index % tones.length]);
}

export function drawStrawBed() {
  const canvas = createCanvas(STRAW_SIZE.width, STRAW_SIZE.height);
  shadeEllipse(canvas, BED, ART.straw);
  for (let index = 0; index < BLADES; index += 1) drawBlade(canvas, index);
  fillEllipse(canvas, HOLLOW, (x, y) => canvas.set(x, y, ART.hollow));
  fillEllipse(canvas, { ...HOLLOW, y: HOLLOW.y + 2, radiusX: HOLLOW.radiusX - 2 }, (x, y) =>
    canvas.set(x, y, (x + y * 2) % 5 === 0 ? ART.straw.mid : ART.straw.dark),
  );
  return outline(canvas, ART.outline);
}

function drawEgg(canvas, egg) {
  const shape = { ...egg, radiusX: egg.radiusX + 1, radiusY: egg.radiusY + 1 };
  fillEllipse(canvas, shape, (x, y) => canvas.set(x, y, ART.outline));
  shadeEllipse(canvas, egg, ART.egg);
}

export function drawEggs() {
  const canvas = createCanvas(EGGS_SIZE.width, EGGS_SIZE.height);
  EGGS.forEach((egg) => drawEgg(canvas, egg));
  EGG_SPOTS.forEach(({ x, y }) => canvas.set(x, y, ART.shell.mid));
  return canvas;
}

export function drawJuiceJar() {
  const canvas = createCanvas(JAR_SIZE.width, JAR_SIZE.height);
  shadeEllipse(canvas, JAR_BODY, ART.clay);
  shadeRect(canvas, JAR_NECK, ART.clay);
  fillRect(canvas, JUICE, ART.juice.mid);
  fillRect(canvas, DRIP, ART.juice.light);
  canvas.set(DRIP.x, DRIP.y + DRIP.height, ART.juice.dark);
  return outline(canvas, ART.outline);
}
