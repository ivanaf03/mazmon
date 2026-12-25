import { createRandom } from '../../src/core/random/rng.js';
import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import { WORKSHOP_LAMPS, WORKSHOP_SIZE } from '../../src/game/capsule/machineGeometry.js';
import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  paste,
  shadeRect,
} from './pixelCanvas.js';

const WORKSHOP_SEED = 1307;
const BRICK = { height: 10, minWidth: 20, extraWidth: 12 };
const BENCH = { y: 214, top: 8, plank: 40 };
const RAIL = {
  y: 58,
  height: 3,
  spans: [
    { x: 138, width: 40 },
    { x: 302, width: 40 },
  ],
};
const CHAIN_LINK = 3;
const STONE_TONES = [ART.workshop.stone.mid, ART.workshop.stone.dark, ART.workshop.stone.light];

function brickTones(roll) {
  const mid = STONE_TONES[Math.floor(roll() * STONE_TONES.length)];
  return { light: ART.workshop.stone.light, mid, dark: ART.workshop.mortar };
}

function drawWall(canvas, roll) {
  fillRect(
    canvas,
    { x: 0, y: 0, width: WORKSHOP_SIZE.width, height: BENCH.y },
    ART.workshop.mortar,
  );
  for (let y = 0; y < BENCH.y; y += BRICK.height) {
    let x = -Math.floor(roll() * BRICK.minWidth);
    while (x < WORKSHOP_SIZE.width) {
      const width = BRICK.minWidth + Math.floor(roll() * BRICK.extraWidth);
      shadeRect(
        canvas,
        { x: x + 1, y: y + 1, width: width - 1, height: BRICK.height - 1 },
        brickTones(roll),
      );
      x += width;
    }
  }
}

function drawBench(canvas) {
  const { width, height } = WORKSHOP_SIZE;
  shadeRect(canvas, { x: 0, y: BENCH.y, width, height: BENCH.top }, ART.workshop.wood);
  const front = { x: 0, y: BENCH.y + BENCH.top, width, height: height - BENCH.y - BENCH.top };
  fillRect(canvas, front, ART.workshop.wood.dark);
  for (let x = BENCH.plank; x < width; x += BENCH.plank) {
    fillRect(canvas, { x, y: front.y, width: 1, height: front.height }, ART.workshop.mortar);
  }
}

function drawHammer(canvas, x) {
  fillRect(canvas, { x: x - 1, y: RAIL.y + 4, width: 2, height: 22 }, ART.workshop.wood.light);
  shadeRect(canvas, { x: x - 5, y: RAIL.y + 26, width: 10, height: 5 }, ART.workshop.metal);
}

function drawWrench(canvas, x) {
  fillRect(canvas, { x: x - 1, y: RAIL.y + 4, width: 3, height: 24 }, ART.workshop.metal.mid);
  fillEllipse(canvas, { x, y: RAIL.y + 30, radiusX: 3 }, (px, py) =>
    canvas.set(px, py, ART.workshop.metal.light),
  );
  fillRect(canvas, { x: x - 1, y: RAIL.y + 31, width: 2, height: 3 }, ART.workshop.mortar);
}

function drawSaw(canvas, x) {
  shadeRect(canvas, { x: x - 3, y: RAIL.y + 4, width: 7, height: 6 }, ART.workshop.wood);
  for (let y = 0; y < 22; y += 1) {
    fillRect(
      canvas,
      { x: x - 2, y: RAIL.y + 10 + y, width: 5 - (y % 2), height: 1 },
      ART.workshop.metal.light,
    );
  }
}

function drawPliers(canvas, x) {
  line(canvas, { x: x - 3, y: RAIL.y + 4 }, { x, y: RAIL.y + 22 }, ART.workshop.wood.light);
  line(canvas, { x: x + 3, y: RAIL.y + 4 }, { x, y: RAIL.y + 22 }, ART.workshop.wood.light);
  fillRect(canvas, { x: x - 1, y: RAIL.y + 22, width: 3, height: 7 }, ART.workshop.metal.mid);
}

function drawTools(canvas) {
  RAIL.spans.forEach((span) =>
    shadeRect(canvas, { ...span, y: RAIL.y, height: RAIL.height }, ART.workshop.wood),
  );
  const tools = [drawHammer, drawWrench, drawSaw, drawPliers];
  const spots = [146, 166, 312, 332];
  const layer = createCanvas(WORKSHOP_SIZE.width, WORKSHOP_SIZE.height);
  tools.forEach((draw, index) => draw(layer, spots[index]));
  paste(canvas, outline(layer, ART.workshop.mortar));
}

function drawChains(canvas) {
  WORKSHOP_LAMPS.forEach(({ x, y }) => {
    for (let link = 0; link < y; link += CHAIN_LINK) {
      fillRect(
        canvas,
        { x: x + (link % 2), y: link, width: 1, height: CHAIN_LINK - 1 },
        ART.workshop.chain,
      );
    }
  });
}

function drawBenchClutter(canvas) {
  const layer = createCanvas(WORKSHOP_SIZE.width, WORKSHOP_SIZE.height);
  shadeRect(layer, { x: 140, y: BENCH.y - 9, width: 16, height: 9 }, ART.workshop.wood);
  fillEllipse(layer, { x: 166, y: BENCH.y - 4, radiusX: 4, radiusY: 3 }, (x, y) =>
    layer.set(x, y, ART.workshop.metal.mid),
  );
  shadeRect(layer, { x: 318, y: BENCH.y - 6, width: 10, height: 6 }, ART.workshop.metal);
  fillRect(layer, { x: 334, y: BENCH.y - 3, width: 6, height: 3 }, ART.workshop.metal.light);
  paste(canvas, outline(layer, ART.workshop.mortar));
}

export function drawWorkshop() {
  const canvas = createCanvas(WORKSHOP_SIZE.width, WORKSHOP_SIZE.height);
  const roll = createRandom(WORKSHOP_SEED).channel('workshop');
  drawWall(canvas, roll);
  drawBench(canvas);
  drawChains(canvas);
  drawTools(canvas);
  drawBenchClutter(canvas);
  return canvas;
}
