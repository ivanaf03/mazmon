import { GROUND } from './groundKinds.js';

const PASSES = 3;
const HALF = 0.5;
const SOLID = 0.999;
const WAVES = Object.freeze({
  across: { x: 0.17, bend: 1.4, y: 0.09 },
  down: { y: 0.21, bend: 1.8, x: 0.07 },
  ripple: { x: 0.43, y: 0.37, weight: 0.15 },
});

const clamp = (value, limit) => Math.max(0, Math.min(limit, value));

function blurLines(source, { count, length, stride, step }, radius) {
  const result = new Float32Array(source.length);
  const window = radius * 2 + 1;
  for (let line = 0; line < count; line += 1) {
    const at = (offset) => source[line * stride + clamp(offset, length - 1) * step];
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) sum += at(offset);
    for (let offset = 0; offset < length; offset += 1) {
      result[line * stride + offset * step] = sum / window;
      sum += at(offset + radius + 1) - at(offset - radius);
    }
  }
  return result;
}

function boxBlur(source, { width, height }, radius) {
  const rows = { count: height, length: width, stride: width, step: 1 };
  const columns = { count: width, length: height, stride: 1, step: width };
  return blurLines(blurLines(source, rows, radius), columns, radius);
}

function hazardMask(ground, { width, height }) {
  const mask = new Float32Array(width * height);
  for (let index = 0; index < mask.length; index += 1) {
    const x = Math.floor((index % width) / ground.tileSize);
    const y = Math.floor(Math.floor(index / width) / ground.tileSize);
    mask[index] = ground.nearest(x, y) === GROUND.hazard ? 1 : 0;
  }
  return mask;
}

function waveAt(x, y) {
  const { across, down, ripple } = WAVES;
  const swell =
    Math.sin(x * across.x + across.bend * Math.sin(y * across.y)) +
    Math.sin(y * down.y + down.bend * Math.sin(x * down.x));
  return swell * HALF + Math.sin(x * ripple.x + y * ripple.y) * ripple.weight;
}

export function createShoreline(ground, size, { smoothing, limit, wobble }) {
  const mask = hazardMask(ground, size);
  const near = boxBlur(mask, size, limit);
  let field = mask;
  for (let pass = 0; pass < PASSES; pass += 1) field = boxBlur(field, size, smoothing);
  return (px, py) => {
    const index = py * size.width + px;
    if (near[index] >= SOLID) return true;
    if (near[index] <= 1 - SOLID) return false;
    return field[index] + waveAt(px, py) * wobble > HALF;
  };
}
