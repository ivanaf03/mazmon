import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import {
  HANGING_LANTERNS,
  LANTERN_SIZE,
  MACHINE_PARTS as PARTS,
  MACHINE_SIZE,
} from '../../src/game/capsule/machineGeometry.js';
import { createCanvas, fillEllipse, fillRect, line, outline, shadeRect } from './pixelCanvas.js';

const ROOF = { ridgeY: 2, ridgeInset: 42, eaveTopY: 4, eaveBottomY: 19, topInset: 38, tileRows: 3 };
const TRIM = { y: 19, height: 4, inset: 5 };
const POST_WIDTH = 3;
const RAIL_HEIGHT = 4;
const PLANK_WIDTH = 12;
const BAND_HEIGHT = 3;
const GLASS_LIGHT_SPAN = 60;
const SHINE_ALPHA = 70;
const GLINT_ALPHA = 150;
const FUNNEL_WIDTH = 40;

export function blankLayer() {
  return createCanvas(MACHINE_SIZE.width, MACHINE_SIZE.height);
}

function roofRowSpan(y) {
  const progress = (y - ROOF.eaveTopY) / (ROOF.eaveBottomY - ROOF.eaveTopY);
  const inset = Math.round(ROOF.topInset * (1 - progress));
  return { left: inset, right: MACHINE_SIZE.width - 1 - inset };
}

function drawRoofTiles(canvas) {
  for (let y = ROOF.eaveTopY; y < ROOF.eaveBottomY; y += 1) {
    const { left, right } = roofRowSpan(y);
    const firstOfRow = (y - ROOF.eaveTopY) % ROOF.tileRows === 0;
    for (let x = left; x <= right; x += 1) {
      const edge = x <= left + 1 ? ART.roof.light : ART.roof.mid;
      const tone = x >= right - 1 ? ART.roof.dark : edge;
      canvas.set(x, y, firstOfRow ? ART.roof.light : tone);
    }
  }
}

function drawRidge(canvas) {
  const width = MACHINE_SIZE.width - ROOF.ridgeInset * 2;
  shadeRect(canvas, { x: ROOF.ridgeInset, y: ROOF.ridgeY, width, height: 2 }, ART.brass);
  const center = MACHINE_SIZE.width / 2;
  fillEllipse(canvas, { x: center, y: ROOF.ridgeY - 1, radiusX: 2, radiusY: 1 }, (x, y) =>
    canvas.set(x, y, x < center ? ART.gem.light : ART.gem.mid),
  );
}

export function drawRoof() {
  const canvas = blankLayer();
  drawRidge(canvas);
  drawRoofTiles(canvas);
  const trimWidth = MACHINE_SIZE.width - TRIM.inset * 2;
  shadeRect(canvas, { x: TRIM.inset, y: TRIM.y, width: trimWidth, height: TRIM.height }, ART.brass);
  [0, MACHINE_SIZE.width - 3].forEach((x) =>
    fillRect(canvas, { x, y: ROOF.eaveBottomY - 2, width: 3, height: 2 }, ART.roof.light),
  );
  return outline(canvas, ART.outline);
}

function drawGlassInterior(canvas) {
  const { x, y, width, height } = PARTS.glass;
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      const depth = column - x + (row - y);
      const tone = depth < GLASS_LIGHT_SPAN / 2 ? ART.glass.light : ART.glass.mid;
      canvas.set(column, row, depth > GLASS_LIGHT_SPAN * 1.5 ? ART.glass.dark : tone);
    }
  }
}

function drawRacks(canvas) {
  const { x, width } = PARTS.glass;
  [0, 1].forEach((row) => {
    const y = PARTS.rack.y + row * PARTS.rack.rowGap;
    fillRect(canvas, { x: x + 4, y, width: width - 8, height: 1 }, ART.brass.light);
    fillRect(canvas, { x: x + 4, y: y + 1, width: width - 8, height: 1 }, ART.brass.dark);
  });
  HANGING_LANTERNS.forEach(({ x: hookX, row }) => {
    const y = PARTS.rack.y + row * PARTS.rack.rowGap + 2;
    fillRect(
      canvas,
      { x: hookX, y, width: 1, height: LANTERN_SIZE.string },
      ART.lanternFrame.light,
    );
  });
}

function drawFunnel(canvas) {
  const { chute } = PARTS;
  const center = chute.x + chute.width / 2;
  for (let row = 0; row < chute.height; row += 1) {
    const half = Math.round(
      (FUNNEL_WIDTH - (FUNNEL_WIDTH - chute.width) * (row / chute.height)) / 2,
    );
    for (let x = center - half; x < center + half; x += 1) {
      const inner = Math.abs(x - center) < chute.width / 2 - 1 && row > 1;
      const tone = x < center ? ART.brass.light : ART.brass.mid;
      canvas.set(x, chute.y + row, inner ? ART.outline : tone);
    }
  }
}

function drawGearBackdrop(canvas) {
  const { gearWindow } = PARTS;
  fillEllipse(canvas, { x: gearWindow.x, y: gearWindow.y, radiusX: gearWindow.radius }, (x, y) =>
    canvas.set(x, y, ART.glass.dark),
  );
}

export function drawGlassBack() {
  const canvas = blankLayer();
  drawGlassInterior(canvas);
  drawRacks(canvas);
  drawFunnel(canvas);
  drawGearBackdrop(canvas);
  return canvas;
}

function drawShine(canvas) {
  const { x, y, height } = PARTS.glass;
  const streaks = [
    { from: { x: x + 6, y: y + 30 }, to: { x: x + 30, y: y + 6 } },
    { from: { x: x + 6, y: y + 36 }, to: { x: x + 33, y: y + 9 } },
    { from: { x: x + 6, y: y + height - 16 }, to: { x: x + 14, y: y + height - 24 } },
  ];
  streaks.forEach(({ from, to }) => line(canvas, from, to, ART.glass.shine, SHINE_ALPHA));
  canvas.set(x + 8, y + 8, ART.glass.shine, GLINT_ALPHA);
  canvas.set(x + 9, y + 7, ART.glass.shine, GLINT_ALPHA);
}

export function drawGlassFront() {
  const canvas = blankLayer();
  const { x, y, width, height } = PARTS.glass;
  drawShine(canvas);
  shadeRect(canvas, { x, y, width: POST_WIDTH, height }, ART.brass);
  shadeRect(canvas, { x: x + width - POST_WIDTH, y, width: POST_WIDTH, height }, ART.brass);
  shadeRect(canvas, { x, y: y + height - RAIL_HEIGHT, width, height: RAIL_HEIGHT }, ART.brass);
  return outline(canvas, ART.outline);
}

function drawPlanks(canvas) {
  const { x, y, width, height } = PARTS.body;
  for (let column = x + PLANK_WIDTH; column < x + width - 1; column += PLANK_WIDTH) {
    fillRect(
      canvas,
      { x: column, y: y + BAND_HEIGHT, width: 1, height: height - BAND_HEIGHT * 2 },
      ART.violet.dark,
    );
    fillRect(
      canvas,
      { x: column + 1, y: y + BAND_HEIGHT, width: 1, height: height - BAND_HEIGHT * 2 },
      ART.violet.light,
    );
  }
}

function drawFeet(canvas) {
  const { body, feet } = PARTS;
  [body.x + feet.inset, body.x + body.width - feet.inset - feet.width].forEach((x) =>
    shadeRect(canvas, { x, y: feet.y, width: feet.width, height: feet.height }, ART.brass),
  );
}

function cutGearWindow(canvas) {
  const { gearWindow } = PARTS;
  const ring = { x: gearWindow.x, y: gearWindow.y, radiusX: gearWindow.radius + 1 };
  fillEllipse(canvas, ring, (x, y, nx, ny) =>
    canvas.set(x, y, nx + ny < 0 ? ART.brass.light : ART.brass.dark),
  );
  fillEllipse(canvas, { ...ring, radiusX: gearWindow.radius - 1 }, (x, y) => canvas.clear(x, y));
}

function drawTrayHollow(canvas) {
  const { tray } = PARTS;
  shadeRect(canvas, tray, { light: ART.violet.dark, mid: ART.glass.dark, dark: ART.violet.light });
}

export function drawBody() {
  const canvas = blankLayer();
  const { x, y, width, height } = PARTS.body;
  shadeRect(canvas, PARTS.body, ART.violet);
  drawPlanks(canvas);
  shadeRect(canvas, { x, y, width, height: BAND_HEIGHT }, ART.brass);
  shadeRect(canvas, { x, y: y + height - BAND_HEIGHT, width, height: BAND_HEIGHT }, ART.brass);
  drawFeet(canvas);
  drawTrayHollow(canvas);
  cutGearWindow(canvas);
  return outline(canvas, ART.outline);
}
