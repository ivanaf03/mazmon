import { createCanvas } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { BLOCK } from './ground.js';

const TURN = Math.PI * 2;
const SPARK_CELL = 16;
export const LIQUID_FRAMES = 6;

function eachFlow(frame, seed, paint) {
  const canvas = createCanvas(BLOCK, BLOCK);
  const turn = (TURN * frame) / LIQUID_FRAMES;
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const sway = softNoise(x, y, { cell: 16, period: BLOCK, seed }) * TURN * 1.5;
    canvas.set(x, y, paint({ x, y, turn, sway }));
  });
  return canvas;
}

function rippleTone(ramp, level) {
  if (level > 0.93) return ramp[4];
  if (level > 0.72) return ramp[3];
  if (level > -0.1) return ramp[2];
  return level > -0.72 ? ramp[1] : ramp[0];
}

export function drawWaves(frame, { ramp, seed = 51 }) {
  return eachFlow(frame, seed, ({ x, y, turn, sway }) => {
    const along = Math.sin((TURN * (x + y * 2)) / BLOCK + sway + turn);
    const across = Math.sin((TURN * (y * 5 - x)) / BLOCK + sway * 1.4 - turn);
    return rippleTone(ramp, along * 0.4 + across * 0.6);
  });
}

export function drawMagma(frame, { ramp, seed = 61 }) {
  return eachFlow(frame, seed, ({ x, y, turn, sway }) => {
    const crust = softNoise(x, y, { cell: 8, period: BLOCK, seed: seed + 1 });
    const flow = Math.sin((TURN * (x * 2 + y)) / BLOCK + sway * 1.3 + turn);
    const vein = Math.abs(Math.sin(crust * TURN + flow * 0.8));
    const glow = 0.5 + Math.sin(turn + crust * TURN) * 0.08;
    if (vein < 0.16) return ramp[5];
    if (vein < 0.34) return ramp[4];
    return toneAt(ramp.slice(0, 4), glow + flow * 0.28 - (vein - 0.6) * 0.5);
  });
}

function sparkTone(x, y, { frame, seed, glow }) {
  const column = Math.floor(x / SPARK_CELL);
  const row = Math.floor(y / SPARK_CELL);
  const birth = Math.floor(hash(column, row, seed) * LIQUID_FRAMES);
  if ((frame + birth) % LIQUID_FRAMES > 1) return null;
  const dx = Math.abs((x % SPARK_CELL) - 3 - Math.floor(hash(column, row, seed + 1) * 10));
  const dy = Math.abs((y % SPARK_CELL) - 3 - Math.floor(hash(column, row, seed + 2) * 10));
  if (dx + dy === 0) return glow[1];
  return dx + dy === 1 ? glow[0] : null;
}

export function drawChasm(frame, { ramp, mist, glow, seed = 71 }) {
  return eachFlow(frame, seed, ({ x, y, turn }) => {
    const drift = softNoise(x, y, { cell: 16, period: BLOCK, seed: seed + 3 });
    const haze = Math.sin(TURN * (drift * 1.6 + y / BLOCK) + turn);
    const spark = glow && sparkTone(x, y, { frame, seed, glow });
    return spark ?? (haze > 0.86 ? mist : toneAt(ramp, 0.5 + haze * 0.5));
  });
}
