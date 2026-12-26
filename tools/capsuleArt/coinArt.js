import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import { COIN_DISH, LARGE_COIN } from '../../src/game/capsule/machineGeometry.js';
import { createCanvas, fillEllipse, fillRect, outline } from './pixelCanvas.js';

const SMALL_RADIUS = 3;
const RIM_START = 0.75;
const CUE = { shaft: 6, head: 4, thickness: 2 };

function coinCanvas(radius) {
  const size = radius * 2 + 3;
  return { canvas: createCanvas(size, size), center: Math.floor(size / 2) };
}

function coinTone(nx, ny) {
  if (nx + ny > 0.6) return ART.coin.dark;
  return nx + ny < -0.4 ? ART.coin.light : ART.coin.mid;
}

export function drawCoin() {
  const { canvas, center } = coinCanvas(SMALL_RADIUS);
  fillEllipse(canvas, { x: center, y: center, radiusX: SMALL_RADIUS }, (x, y, nx, ny) =>
    canvas.set(x, y, coinTone(nx, ny)),
  );
  fillRect(canvas, { x: center, y: center - 1, width: 1, height: 3 }, ART.coin.dark);
  return outline(canvas, ART.outline);
}

function drawEngravedEye(canvas, center) {
  [1, 3, 1].forEach((half, index) =>
    fillRect(
      canvas,
      { x: center - half, y: center - 1 + index, width: half * 2 + 1, height: 1 },
      ART.coin.dark,
    ),
  );
  canvas.set(center, center, ART.coin.light);
}

export function drawLargeCoin() {
  const { canvas, center } = coinCanvas(LARGE_COIN.radius);
  fillEllipse(canvas, { x: center, y: center, radiusX: LARGE_COIN.radius }, (x, y, nx, ny) => {
    const isRim = Math.hypot(nx, ny) > RIM_START;
    canvas.set(x, y, isRim ? coinTone(nx, ny) : ART.coin.mid);
  });
  drawEngravedEye(canvas, center);
  return outline(canvas, ART.outline);
}

export function drawCoinDish() {
  const { width, height } = COIN_DISH;
  const canvas = createCanvas(width, height);
  const center = { x: width / 2 - 1, radiusX: width / 2 - 2 };
  fillEllipse(canvas, { ...center, y: 4, radiusY: 3 }, (x, y) => canvas.set(x, y, ART.brass.dark));
  fillEllipse(canvas, { ...center, y: 3, radiusY: 2 }, (x, y) => canvas.set(x, y, ART.brass.light));
  fillEllipse(canvas, { ...center, radiusX: center.radiusX - 2, y: 3, radiusY: 1 }, (x, y) =>
    canvas.set(x, y, ART.glass.dark),
  );
  fillRect(canvas, { x: center.x - 6, y: 7, width: 13, height: 1 }, ART.brass.mid);
  return outline(canvas, ART.outline);
}

export function drawCoinCue() {
  const width = CUE.shaft + CUE.head + 2;
  const height = CUE.head * 2 + 1;
  const canvas = createCanvas(width, height);
  const middle = Math.floor(height / 2);
  fillRect(
    canvas,
    { x: 1, y: middle - 1, width: CUE.shaft, height: CUE.thickness + 1 },
    ART.paper.lit.mid,
  );
  for (let column = 0; column < CUE.head; column += 1) {
    const half = CUE.head - 1 - column;
    fillRect(
      canvas,
      { x: 1 + CUE.shaft + column, y: middle - half, width: 1, height: half * 2 + 1 },
      ART.paper.lit.light,
    );
  }
  return outline(canvas, ART.outline);
}
