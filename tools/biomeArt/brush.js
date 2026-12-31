const HASH_X = 374761393;
const HASH_Y = 668265263;
const HASH_SEED = 2147483647;
const HASH_MIX = 1274126177;
const UINT_RANGE = 2 ** 32;
const LIGHT = { x: -0.5, y: -0.7, z: 0.52 };

export function hash(x, y, seed = 0) {
  let value = (Math.imul(x, HASH_X) + Math.imul(y, HASH_Y) + Math.imul(seed, HASH_SEED)) | 0;
  value = Math.imul(value ^ (value >>> 13), HASH_MIX);
  return ((value ^ (value >>> 16)) >>> 0) / UINT_RANGE;
}

function wrapped(value, size) {
  return ((value % size) + size) % size;
}

function smooth(share) {
  return share * share * (3 - 2 * share);
}

export function softNoise(x, y, { cell, period, seed = 0 }) {
  const cells = period / cell;
  const left = Math.floor(x / cell);
  const top = Math.floor(y / cell);
  const across = smooth(x / cell - left);
  const down = smooth(y / cell - top);
  const at = (dx, dy) => hash(wrapped(left + dx, cells), wrapped(top + dy, cells), seed);
  const upper = at(0, 0) * (1 - across) + at(1, 0) * across;
  const lower = at(0, 1) * (1 - across) + at(1, 1) * across;
  return upper * (1 - down) + lower * down;
}

export function toneAt(ramp, brightness) {
  const index = Math.floor(brightness * ramp.length);
  return ramp[Math.min(ramp.length - 1, Math.max(0, index))];
}

export function ballLight(dx, dy, radius) {
  const nx = dx / radius;
  const ny = dy / radius;
  const flat = nx * nx + ny * ny;
  if (flat > 1) return null;
  const nz = Math.sqrt(1 - flat);
  return Math.max(0, nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z);
}

export function eachPixel({ width, height, x = 0, y = 0 }, visit) {
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) visit(x + column, y + row, column, row);
  }
}

export function drawRows(canvas, { x, y }, rows, colors) {
  rows.forEach((row, dy) =>
    [...row].forEach((character, dx) => {
      const color = colors[character];
      if (color !== undefined) canvas.set(x + dx, y + dy, color);
    }),
  );
}

export function groundShadow(canvas, { x, y, radiusX, radiusY }, { color, alpha }) {
  eachPixel({ width: canvas.width, height: canvas.height }, (px, py) => {
    const dx = (px + 0.5 - x) / radiusX;
    const dy = (py + 0.5 - y) / radiusY;
    if (dx * dx + dy * dy <= 1 && canvas.alphaAt(px, py) === 0) canvas.set(px, py, color, alpha);
  });
}
