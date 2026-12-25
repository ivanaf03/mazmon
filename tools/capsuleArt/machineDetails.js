import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import { MACHINE_PARTS as PARTS } from '../../src/game/capsule/machineGeometry.js';
import { blankLayer } from './machineLayers.js';
import { createCanvas, fillEllipse, fillRect, line, outline, shadeRect } from './pixelCanvas.js';

const PLATE_TONES = { light: ART.violet.mid, mid: ART.violet.dark, dark: ART.outline };
const TOOTH_WIDTH = 4;
const BROW_RISE = 3;
const GLOW_RINGS = [
  { radius: 1, alpha: 230 },
  { radius: 3, alpha: 140 },
  { radius: 5, alpha: 70 },
  { radius: 7, alpha: 30 },
];
const COIN_SIZE = 7;

function drawSockets(canvas) {
  const { eye } = PARTS;
  PARTS.eyes.forEach(({ x, y }) => {
    fillEllipse(
      canvas,
      { x, y, radiusX: Math.ceil(eye.width / 2), radiusY: Math.ceil(eye.height / 2) },
      (px, py) => canvas.set(px, py, ART.outline),
    );
  });
}

function drawBrows(canvas) {
  const { eye } = PARTS;
  PARTS.eyes.forEach(({ x, y }, index) => {
    const inner = index === 0 ? x + eye.width / 2 : x - eye.width / 2;
    const outer = index === 0 ? x - eye.width / 2 : x + eye.width / 2;
    const top = y - eye.height / 2 - 2;
    line(canvas, { x: outer, y: top - BROW_RISE }, { x: inner, y: top }, ART.brass.light);
  });
}

function drawGrin(canvas) {
  const { x, y, width, height } = PARTS.mouth;
  fillRect(canvas, PARTS.mouth, ART.mouth.dark);
  for (let column = x; column < x + width; column += TOOTH_WIDTH) {
    const half = TOOTH_WIDTH / 2;
    for (let step = 0; step < half; step += 1) {
      canvas.set(column + step, y + step, ART.mouth.teeth);
      canvas.set(column + TOOTH_WIDTH - 1 - step, y + step, ART.mouth.teeth);
      canvas.set(column + half + step, y + height - 1 - step, ART.mouth.teeth);
    }
  }
}

export function drawFace() {
  const canvas = blankLayer();
  shadeRect(canvas, PARTS.face, PLATE_TONES);
  drawSockets(canvas);
  drawBrows(canvas);
  drawGrin(canvas);
  return outline(canvas, ART.outline);
}

export function drawSlot() {
  const canvas = blankLayer();
  shadeRect(canvas, PARTS.slot, ART.brass);
  fillRect(canvas, PARTS.slit, ART.outline);
  fillRect(canvas, { ...PARTS.slit, width: 1 }, ART.brass.dark);
  return outline(canvas, ART.outline);
}

export function drawTrayFront() {
  const canvas = blankLayer();
  const { x, y, width, height, lip } = PARTS.tray;
  shadeRect(canvas, { x: x - 2, y: y + height - lip, width: width + 4, height: lip }, ART.brass);
  fillRect(
    canvas,
    { x: x + 2, y: y + height - lip + 2, width: width - 4, height: 1 },
    ART.brass.dark,
  );
  return outline(canvas, ART.outline);
}

export function drawCrank() {
  const { size, length, knob } = PARTS.crank;
  const canvas = createCanvas(size, size);
  const center = Math.floor(size / 2);
  fillRect(canvas, { x: center, y: center - 1, width: length, height: 3 }, ART.steel.mid);
  fillRect(canvas, { x: center, y: center - 1, width: length, height: 1 }, ART.steel.light);
  fillRect(canvas, { x: center, y: center + 1, width: length, height: 1 }, ART.steel.dark);
  fillEllipse(canvas, { x: center, y: center, radiusX: knob }, (x, y, nx, ny) =>
    canvas.set(x, y, nx + ny < 0 ? ART.brass.light : ART.brass.mid),
  );
  fillEllipse(canvas, { x: center + length, y: center, radiusX: knob }, (x, y, nx, ny) =>
    canvas.set(x, y, nx + ny < -0.4 ? ART.gem.light : ART.gem.mid),
  );
  return outline(canvas, ART.outline);
}

export function drawGear({ radius, teeth }) {
  const size = radius * 2 + 5;
  const canvas = createCanvas(size, size);
  const center = Math.floor(size / 2);
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const angle = (tooth / teeth) * Math.PI * 2;
    const tip = {
      x: center + Math.cos(angle) * (radius + 1),
      y: center + Math.sin(angle) * (radius + 1),
    };
    line(canvas, { x: center, y: center }, tip, ART.steel.mid);
  }
  fillEllipse(canvas, { x: center, y: center, radiusX: radius - 1 }, (x, y, nx, ny) =>
    canvas.set(x, y, nx + ny < -0.5 ? ART.steel.light : ART.steel.mid),
  );
  fillEllipse(canvas, { x: center, y: center, radiusX: 1 }, (x, y) =>
    canvas.set(x, y, ART.steel.dark),
  );
  return outline(canvas, ART.outline);
}

export function drawEye() {
  const { width, height } = PARTS.eye;
  const canvas = createCanvas(width, height);
  const centerX = (width - 1) / 2;
  const centerY = (height - 1) / 2;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = (x - centerX) / centerX;
      const ny = (y - centerY) / centerY;
      if (Math.abs(nx) + Math.abs(ny) > 1) continue;
      const tone = nx + ny < -0.3 ? ART.gem.light : ART.gem.mid;
      canvas.set(x, y, nx + ny > 0.5 ? ART.gem.dark : tone);
    }
  }
  return canvas;
}

export function drawPupil() {
  const { pupil } = PARTS.eye;
  const canvas = createCanvas(pupil, pupil);
  fillRect(canvas, { x: 0, y: 0, width: pupil, height: pupil }, ART.outline);
  canvas.set(0, 0, ART.light);
  return canvas;
}

export function drawSlotGlow() {
  const size = GLOW_RINGS.at(-1).radius * 2 + 1;
  const canvas = createCanvas(size, size);
  const center = Math.floor(size / 2);
  [...GLOW_RINGS]
    .reverse()
    .forEach(({ radius, alpha }) =>
      fillEllipse(canvas, { x: center, y: center, radiusX: radius }, (x, y) =>
        canvas.set(x, y, ART.light, alpha),
      ),
    );
  return canvas;
}

export function drawCoin() {
  const canvas = createCanvas(COIN_SIZE + 2, COIN_SIZE + 2);
  const center = Math.floor((COIN_SIZE + 2) / 2);
  fillEllipse(
    canvas,
    { x: center, y: center, radiusX: Math.floor(COIN_SIZE / 2) },
    (x, y, nx, ny) => {
      const tone = nx + ny < -0.4 ? ART.coin.light : ART.coin.mid;
      canvas.set(x, y, nx + ny > 0.6 ? ART.coin.dark : tone);
    },
  );
  fillRect(canvas, { x: center, y: center - 1, width: 1, height: 3 }, ART.coin.dark);
  return outline(canvas, ART.outline);
}
