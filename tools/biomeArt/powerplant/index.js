import { drawGate, drawPassage } from '../gates.js';
import { cropTile } from '../tileSheet.js';
import { PIT_FRAMES, STRIPES, drawGrate, drawPit, drawPlates, drawWalkway } from './ground.js';
import { drawBarrel, drawCoil, drawConsole, drawGenerator } from './machines.js';
import { PLANT } from './palette.js';
import { drawBulkhead, drawPlantFrame } from './walls.js';
import {
  CABLE_PHASES,
  CABLE_SHAPES,
  drawCable,
  drawEmblem,
  drawLamp,
  drawMonitor,
} from './wiring.js';

const { steel, amber, ink, abyss } = PLANT;
const GATE = { ramp: steel, band: [amber[0], amber[2], amber[4]], ink };
const LOOP = 4;

function framesOf(count, draw) {
  return Array.from({ length: count }, (unused, frame) => draw(frame));
}

function wallPieces() {
  const bulkhead = drawBulkhead();
  return Object.fromEntries(Array.from({ length: 12 }, (unused, index) => [index + 8, bulkhead]));
}

export function drawPowerplant() {
  const plates = drawPlates();
  const walkway = drawWalkway();
  const pit = drawPit(0);
  return {
    id: 'powerplant',
    edges: 'straight',
    floor: plates,
    path: walkway,
    pieces: {
      ...wallPieces(),
      0: cropTile(plates, 0, 0),
      1: cropTile(plates, 1, 1),
      2: cropTile(plates, 2, 1),
      4: cropTile(walkway, 0, 0),
      20: drawPassage([ink, abyss[2], steel[0], steel[1]]),
      21: drawGate(GATE, true),
      22: cropTile(walkway, 1, 1),
      23: drawGate(GATE, false),
      25: drawBarrel(),
      29: cropTile(pit, 0, 0),
      30: cropTile(pit, 1, 0),
    },
    frame: drawPlantFrame(),
    hazard: { frameMs: 200, bank: 9, border: STRIPES, frames: framesOf(PIT_FRAMES, drawPit) },
    props: {
      coil: {
        footprint: { width: 2, height: 2 },
        layer: 'tall',
        drop: 1,
        frameMs: 140,
        frames: framesOf(LOOP, drawCoil),
      },
      generator: {
        footprint: { width: 3, height: 3 },
        layer: 'tall',
        drop: 1,
        frameMs: 90,
        frames: framesOf(LOOP, drawGenerator),
      },
      console: {
        footprint: { width: 2, height: 1 },
        layer: 'tall',
        frameMs: 260,
        frames: framesOf(LOOP, drawConsole),
      },
      cable: {
        footprint: { width: 1, height: 1 },
        layer: 'flat',
        frameMs: 110,
        joins: ['coil', 'generator', 'emblem'],
        frames: framesOf(CABLE_PHASES * CABLE_SHAPES, (index) =>
          drawCable(index % CABLE_SHAPES, Math.floor(index / CABLE_SHAPES)),
        ),
      },
      grate: { footprint: { width: 2, height: 1 }, layer: 'flat', frames: [drawGrate()] },
      emblem: {
        footprint: { width: 3, height: 3 },
        layer: 'flat',
        frameMs: 320,
        frames: framesOf(LOOP, drawEmblem),
      },
      monitor: {
        footprint: { width: 1, height: 1 },
        layer: 'wall',
        drop: -1,
        frameMs: 260,
        frames: framesOf(LOOP, drawMonitor),
      },
      lamp: {
        footprint: { width: 1, height: 1 },
        layer: 'wall',
        drop: 14,
        frameMs: 300,
        frames: framesOf(3, drawLamp),
      },
    },
  };
}
