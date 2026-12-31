import { createCanvas, outline } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, groundShadow, hash, toneAt } from '../brush.js';

const TURN = Math.PI * 2;
const LIGHT_ANGLE = -2.3;
const FACETS = 5;
const CROWN_REACH = 0.42;
const SHADOW_ALPHA = 95;

function facetLight({ dx, dy, reach }, id) {
  const turned = (Math.atan2(dy, dx) + TURN + id * TURN) % TURN;
  const facet = Math.floor((turned / TURN) * FACETS);
  if (reach < CROWN_REACH) return 0.74;
  const middle = ((facet + 0.5) / FACETS) * TURN - id * TURN;
  return 0.42 + Math.cos(middle - LIGHT_ANGLE) * 0.34;
}

function frontClump(clumps, x, y) {
  let best = null;
  clumps.forEach((clump, index) => {
    const dx = (x + 0.5 - clump.x) / clump.radius;
    const dy = (y + 0.5 - clump.y) / (clump.radius * (clump.squash ?? 1));
    const reach =
      Math.hypot(dx, dy) * (0.92 + hash(Math.floor(Math.atan2(dy, dx) * 3), index) * 0.16);
    if (reach > 1) return;
    const front = (clump.front ?? 0) + (1 - reach);
    if (!best || front > best.front) best = { dx, dy, reach, front, clump, index };
  });
  return best;
}

export function paintRock(canvas, clumps, { ramp, seed }) {
  eachPixel({ width: canvas.width, height: canvas.height }, (x, y) => {
    const hit = frontClump(clumps, x, y);
    if (!hit) return;
    const rim = hit.reach > 0.86 ? 0.6 : 1;
    const grain = (hash(Math.floor(x / 2), Math.floor(y / 2), seed) - 0.5) * 0.16;
    const light = facetLight(hit, hash(hit.index, 5, seed)) * rim + grain + (hit.clump.lift ?? 0);
    canvas.set(x, y, toneAt(ramp, light));
  });
}

export function castShadow(canvas, color, { lift = 4, reach = 0.46, height = 5 } = {}) {
  groundShadow(
    canvas,
    {
      x: canvas.width / 2 + 1,
      y: canvas.height - lift,
      radiusX: canvas.width * reach,
      radiusY: height,
    },
    { color, alpha: SHADOW_ALPHA },
  );
  return canvas;
}

export function drawBoulder({ ramp, ink, seed, topping }, tiles = 1) {
  const size = tiles * 16;
  const canvas = createCanvas(size + 6, size + 8);
  const middle = canvas.width / 2;
  const radius = size * 0.42;
  const base = canvas.height - radius * 0.86 - 3;
  const clumps = [
    { x: middle, y: base, radius, squash: 0.86, front: 0.2 },
    { x: middle - radius * 0.62, y: base + radius * 0.34, radius: radius * 0.55, front: 0.35 },
    { x: middle + radius * 0.68, y: base + radius * 0.4, radius: radius * 0.48, front: 0.35 },
    { x: middle + radius * 0.12, y: base - radius * 0.5, radius: radius * 0.66, front: 0.1 },
  ];
  paintRock(canvas, clumps, { ramp, seed });
  topping?.(canvas);
  outline(canvas, ink);
  return castShadow(canvas, ink, { height: 2 + tiles * 2 });
}

function paintSpike(canvas, { x, base, height, width, lean = 0 }, { ramp, grooves = 0 }) {
  for (let step = 0; step < height; step += 1) {
    const share = step / height;
    const half = Math.max(0.5, (width / 2) * (1 - share) ** 0.8);
    const middle = x + lean * share;
    for (let px = Math.ceil(middle - half); px <= Math.floor(middle + half); px += 1) {
      const across = (px - middle + half) / (half * 2 + 0.01);
      const ridge = across > 0.4 && across < 0.52 ? 0.25 : 0;
      const groove = grooves && step % grooves === 0 ? -0.22 : 0;
      canvas.set(px, base - step, toneAt(ramp, (across < 0.46 ? 0.72 : 0.3) + ridge + groove));
    }
  }
}

export function drawSpikes(spikes, { size, ramp, ink, shadow, grooves }) {
  const canvas = createCanvas(size.width, size.height);
  spikes.forEach((spike) => {
    const layer = createCanvas(size.width, size.height);
    paintSpike(layer, spike, { ramp, grooves });
    outline(layer, ink);
    eachPixel(size, (x, y) => {
      if (layer.alphaAt(x, y) === 0) return;
      const at = layer.offset(x, y);
      const [red, green, blue] = layer.pixels.subarray(at, at + 3);
      canvas.set(x, y, (red << 16) | (green << 8) | blue);
    });
  });
  return shadow ? castShadow(canvas, ink, shadow) : canvas;
}
