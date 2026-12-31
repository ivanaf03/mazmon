import { ERUPTION } from '../../../src/game/attacks/art/elementGeometry.js';
import { hash } from '../../biomeArt/brush.js';
import { polar } from '../shapes.js';

const FULL_TURN = Math.PI * 2;
const { cell, baseY, burst, loop } = ERUPTION;
const BURST_GROWTH = [0.35, 0.78, 1, 1.04, 1, 0.86, 0.6, 0.3];
const LOOP_GROWTH = 0.66;
const SPREAD_STEPS = [0.8567, 0.7339, 0.6287, 0.5386];

export function firstColor(layers) {
  return layers.find((color) => color !== null && color !== undefined) ?? null;
}

export function eruption(paint) {
  return (moment) => {
    const { frame, isLoop } = moment;
    const phase = (FULL_TURN * frame) / (isLoop ? loop : burst);
    const pose = {
      ...moment,
      phase,
      share: isLoop ? 0.3 : (frame + 0.5) / burst,
      grow: isLoop ? LOOP_GROWTH + Math.sin(phase) * 0.05 : BURST_GROWTH[frame],
    };
    const colorAt = paint(pose);
    return (px, py) => colorAt(px - cell.width / 2, baseY - py);
  };
}

export function inEllipse(x, height, { at, up, wide, tall }) {
  return ((x - at) / wide) ** 2 + ((height - up) / tall) ** 2 <= 1;
}

export function litBall(x, height, { at, up, size }, tones) {
  const dx = (x - at) / size;
  const dy = (height - up) / size;
  if (dx * dx + dy * dy > 1) return null;
  if (Math.hypot(dx + 0.35, dy - 0.4) < 0.3) return tones.glint;
  const light = dy - dx;
  if (light > 0.35) return tones.light;
  return light > -0.5 ? tones.mid : tones.dark;
}

export function scattered(index, seed) {
  return SPREAD_STEPS.map((step, axis) => (hash(seed, axis) + (index + 1) * step) % 1);
}

export function flying({ count, seed, spread, lift, size }, { share, isLoop }) {
  if (isLoop) return [];
  return Array.from({ length: count }, (unused, index) => {
    const [side, speed, weight, roll] = scattered(index, seed);
    const fast = lift * (0.5 + speed * 0.75);
    return {
      at: (side - 0.5) * 2.4 * spread * share,
      up: fast * share * (2.4 - 2 * share),
      size: size * (0.6 + weight * 0.6) * (1 - share * 0.6),
      roll,
    };
  });
}

export function nearestOf(parts, x, height) {
  let best = null;
  for (const part of parts) {
    const depth = 1 - Math.hypot(x - part.at, height - part.up) / part.size;
    if (depth > 0 && (!best || depth > best.depth)) best = { ...part, depth };
  }
  return best;
}

export function facetTone(x, height, { at, wide, tall, lean = 0, cut = 0.72 }, tones) {
  if (height < 0 || height > tall) return null;
  const share = height / tall;
  const side = x - at - lean * share;
  const half = share < cut ? wide * (0.7 + 0.3 * (share / cut)) : (wide * (1 - share)) / (1 - cut);
  if (Math.abs(side) > half) return null;
  if (Math.abs(side + half * 0.3) < 0.7) return tones.glint;
  if (side < -half * 0.3) return tones.light;
  return side < half * 0.4 ? tones.mid : tones.dark;
}

export function strandTone(x, height, { points, tones }) {
  let best = null;
  for (const point of points) {
    const side = x - point.at;
    const depth = point.size - Math.hypot(side, height - point.up);
    if (depth > 0 && (!best || depth > best.depth)) best = { depth, side, size: point.size };
  }
  if (!best) return null;
  if (best.side < -best.size * 0.25) return tones.light;
  return best.side > best.size * 0.4 ? tones.dark : tones.mid;
}

export function twinkle(x, height, { at, up, size }) {
  return Math.sqrt(Math.abs(x - at)) + Math.sqrt(Math.abs(height - up)) < Math.sqrt(size);
}

export function sparklesAround({ count, seed, phase, grow }) {
  return Array.from({ length: count }, (unused, index) => {
    const [dx, dy] = polar(phase + (index / count) * Math.PI * 2, 22 * grow);
    const size = 5 + 6 * Math.abs(Math.sin(phase + hash(index, 0, seed) * 6));
    return { at: dx, up: 28 + dy * 0.95, size };
  });
}

export function sparkleTone(x, height, sparkles, color) {
  return sparkles.some((sparkle) => twinkle(x, height, sparkle)) ? color : null;
}
