import { drawGate, drawPassage } from '../gates.js';
import { cropTile } from '../tileSheet.js';
import { drawDirt, drawGrass } from './ground.js';
import { FOREST } from './palette.js';
import {
  drawBush,
  drawFern,
  drawFlowers,
  drawMushrooms,
  drawOak,
  drawStump,
  drawTallGrass,
} from './plants.js';
import { drawForestFrame, drawThicket, drawVine } from './walls.js';
import { WATER_FRAMES, drawWater } from './water.js';
import { drawBridge, drawFootbridge } from './woodwork.js';

const SWAY_FRAMES = 4;
const { wood, metal, ink, water } = FOREST;
const GATE = { ramp: wood.slice(1), band: metal, ink };

function framesOf(count, draw) {
  return Array.from({ length: count }, (unused, frame) => draw(frame));
}

function wallPieces() {
  const thicket = drawThicket();
  return Object.fromEntries(Array.from({ length: 12 }, (unused, index) => [index + 8, thicket]));
}

export function drawForest() {
  const grass = drawGrass();
  const dirt = drawDirt();
  const still = drawWater(0);
  return {
    id: 'forest',
    edges: 'organic',
    floor: grass,
    path: dirt,
    pieces: {
      ...wallPieces(),
      0: cropTile(grass, 0, 0),
      1: cropTile(grass, 1, 1),
      2: cropTile(grass, 2, 2),
      4: cropTile(dirt, 0, 0),
      20: drawPassage([ink, FOREST.shadow, FOREST.bark[0], FOREST.dirt[0]]),
      21: drawGate(GATE, true),
      22: cropTile(dirt, 1, 1),
      23: drawGate(GATE, false),
      25: drawBush(),
      29: cropTile(still, 0, 0),
      30: cropTile(still, 1, 0),
    },
    frame: drawForestFrame(),
    hazard: { frameMs: 170, bank: 3, foam: water[5], frames: framesOf(WATER_FRAMES, drawWater) },
    props: {
      oak: {
        footprint: { width: 2, height: 2 },
        layer: 'tall',
        frameMs: 420,
        frames: framesOf(SWAY_FRAMES, drawOak),
      },
      mushrooms: {
        footprint: { width: 1, height: 1 },
        layer: 'flat',
        frames: [drawMushrooms()],
      },
      stump: {
        footprint: { width: 1, height: 1 },
        layer: 'tall',
        frames: [drawStump()],
      },
      fern: { footprint: { width: 1, height: 1 }, layer: 'flat', frames: [drawFern()] },
      flowers: {
        footprint: { width: 1, height: 1 },
        layer: 'flat',
        frameMs: 640,
        frames: framesOf(2, (frame) => drawFlowers(frame, 1)),
      },
      daisies: {
        footprint: { width: 1, height: 1 },
        layer: 'flat',
        frameMs: 760,
        frames: framesOf(2, (frame) => drawFlowers(frame, 5)),
      },
      tallGrass: {
        footprint: { width: 1, height: 1 },
        layer: 'flat',
        frameMs: 380,
        frames: framesOf(SWAY_FRAMES, drawTallGrass),
      },
      bridge: {
        footprint: { width: 4, height: 3 },
        layer: 'flat',
        spansHazard: true,
        drop: 5,
        frames: [drawBridge()],
      },
      footbridge: {
        footprint: { width: 2, height: 2 },
        layer: 'flat',
        spansHazard: true,
        drop: 4,
        frames: [drawFootbridge()],
      },
      vine: {
        footprint: { width: 1, height: 1 },
        layer: 'wall',
        drop: 6,
        frameMs: 420,
        frames: framesOf(SWAY_FRAMES, drawVine),
      },
    },
  };
}
