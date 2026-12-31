import { createCanvas, fillEllipse, line, outline } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { castShadow } from './rock.js';

export const SWAY = [0, 1, 0, -1];
const TREE = { width: 48, height: 52 };
const CROWNS = {
  round: [
    { x: 24, y: 28, radius: 12, front: 0 },
    { x: 12, y: 25, radius: 10, front: 0.1 },
    { x: 36, y: 25, radius: 10, front: 0.1 },
    { x: 16, y: 14, radius: 11, front: 0.2, lift: 0.04 },
    { x: 32, y: 14, radius: 11, front: 0.2, lift: 0.02 },
    { x: 24, y: 19, radius: 12, front: 0.45, lift: 0.08 },
  ],
  wide: [
    { x: 10, y: 24, radius: 9 },
    { x: 38, y: 23, radius: 9 },
    { x: 24, y: 24, radius: 11, front: 0.1 },
    { x: 15, y: 15, radius: 10, front: 0.2, lift: 0.04 },
    { x: 33, y: 13, radius: 10, front: 0.2, lift: 0.04 },
    { x: 24, y: 11, radius: 9, front: 0.35, lift: 0.1 },
  ],
};

export function paintTrunk(canvas, { left, right, top, bottom }, { ramp, seed }) {
  for (let y = top; y < bottom; y += 1) {
    const flare = Math.max(0, y - bottom + 5);
    for (let x = left - flare; x < right + flare; x += 1) {
      const across = (x - left + flare) / (right - left + flare * 2);
      const groove = hash(x, Math.floor(y / 5), seed) > 0.72 ? -0.22 : 0;
      canvas.set(x, y, toneAt(ramp, 0.85 - across * 0.7 + groove + (y < top + 5 ? -0.25 : 0)));
    }
  }
}

function paintFruit(canvas, colors, seed) {
  for (let index = 0; index < 14; index += 1) {
    const x = 4 + Math.floor(hash(index, 1, seed) * 40);
    const y = 4 + Math.floor(hash(index, 2, seed) * 28);
    if (canvas.alphaAt(x, y) === 0 || canvas.alphaAt(x + 1, y + 1) === 0) continue;
    canvas.set(x, y, colors[1]);
    canvas.set(x + 1, y, colors[0]);
    canvas.set(x, y + 1, colors[0]);
  }
}

export function drawTree(frame, { crown, bark, ink, seed, shape = 'round', fruit }) {
  const canvas = createCanvas(TREE.width, TREE.height);
  paintTrunk(canvas, { left: 18, right: 30, top: 32, bottom: 48 }, { ramp: bark, seed });
  const clumps = CROWNS[shape].map((clump) => ({
    ...clump,
    x: clump.x + (clump.y < 20 ? SWAY[frame] : 0),
  }));
  paintFoliage(canvas, clumps, { ramp: crown, seed: seed + 1 });
  if (fruit) paintFruit(canvas, fruit, seed + 2);
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 6, reach: 0.44, height: 6 });
}

const TIERS = [
  { top: 24, bottom: 42, half: 19 },
  { top: 13, bottom: 30, half: 15 },
  { top: 2, bottom: 18, half: 10 },
];

export function drawPine(frame, { crown, bark, ink, seed, snow }) {
  const canvas = createCanvas(TREE.width, 56);
  paintTrunk(canvas, { left: 20, right: 28, top: 38, bottom: 52 }, { ramp: bark, seed });
  TIERS.forEach(({ top, bottom, half }, tier) => {
    const sway = tier === 2 ? SWAY[frame] * 0.6 : 0;
    eachPixel({ x: 0, y: top, width: TREE.width, height: bottom - top }, (x, y, column, row) => {
      const share = row / (bottom - top);
      const ragged = ((x * 7 + tier * 3) % 5) * 0.6;
      const reach = half * share ** 0.8 + 1 + (row % 5) * 0.7 - ragged * share;
      const dx = x - 24 - sway * (1 - share);
      if (Math.abs(dx) > reach || row > bottom - top - 1 - ragged) return;
      const light = 0.62 - (dx / half) * 0.3 - share * 0.24 + (hash(x, y >> 1, seed) - 0.5) * 0.24;
      const isSnowy =
        snow && dx < reach * 0.4 && row % 9 < 4 - share * 2 && hash(x >> 1, row, 9) > 0.2;
      canvas.set(x, y, isSnowy ? snow[dx < -reach * 0.2 ? 1 : 0] : toneAt(crown, light));
    });
    eachPixel({ width: TREE.width, height: 2, x: 0, y: bottom - 1 }, (x, y) => {
      if (tier < 2 || canvas.alphaAt(x, y) === 0) return;
      canvas.set(x, y, crown[0]);
    });
  });
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 6, reach: 0.38, height: 5 });
}

function paintLimb(canvas, from, { angle, length, girth }, { ramp, seed }) {
  const to = { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length };
  for (let side = 0; side < girth; side += 1) {
    const color = toneAt(ramp, 0.85 - (side / girth) * 0.7);
    line(canvas, { x: from.x + side, y: from.y }, { x: to.x + side * 0.6, y: to.y }, color);
  }
  if (girth <= 1 || length < 4) return;
  const split = 0.35 + hash(Math.round(from.x), Math.round(from.y), seed) * 0.4;
  const next = { length: length * 0.72, girth: girth - 1 };
  paintLimb(canvas, to, { ...next, angle: angle - split }, { ramp, seed });
  paintLimb(canvas, to, { ...next, angle: angle + split * 0.9 }, { ramp, seed: seed + 1 });
}

export function drawDeadTree({ bark, ink, seed }) {
  const canvas = createCanvas(TREE.width, TREE.height);
  paintTrunk(canvas, { left: 20, right: 27, top: 30, bottom: 48 }, { ramp: bark, seed });
  paintLimb(canvas, { x: 20, y: 32 }, { angle: -2.1, length: 13, girth: 5 }, { ramp: bark, seed });
  paintLimb(
    canvas,
    { x: 22, y: 31 },
    { angle: -1, length: 12, girth: 5 },
    { ramp: bark, seed: seed + 3 },
  );
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 5, reach: 0.34, height: 4 });
}

const FRONDS = [-3.05, -2.55, -2, -1.15, -0.6, -0.1];

export function drawPalm(frame, { leaves, bark, ink, fruit }) {
  const canvas = createCanvas(54, 58);
  for (let step = 0; step < 32; step += 1) {
    const x = 24 + Math.sin(step / 20) * 5;
    const half = 3.4 - step * 0.04;
    for (let dx = -half; dx <= half; dx += 1) {
      const ring = step % 5 === 0 ? -0.3 : 0;
      canvas.set(x + dx, 53 - step, toneAt(bark, 0.62 - (dx / half) * 0.35 + ring));
    }
  }
  FRONDS.forEach((angle, index) => {
    const sway = SWAY[(frame + index) % 4] * 0.05;
    for (let step = 0; step < 24; step += 1) {
      const x = 29 + Math.cos(angle + sway) * step;
      const y = 21 + Math.sin(angle + sway) * step * 0.62 + (step / 24) ** 2 * 15;
      const wide = Math.sin((step / 24) * Math.PI) * 4 + 1;
      for (let drop = 0; drop < wide; drop += 1) {
        if (drop > 1 && step % 3 === 0) continue;
        canvas.set(x, y + drop, leaves[Math.max(0, 5 - Math.floor(drop * 1.4) - (index % 2))]);
      }
    }
  });
  [26, 31, 28].forEach((x, index) =>
    fillEllipse(canvas, { x, y: 23 + (index % 2) * 2, radiusX: 2 }, (px, py, nx, ny) =>
      canvas.set(px, py, fruit[nx + ny < 0 ? 1 : 0]),
    ),
  );
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 5, reach: 0.34, height: 4 });
}

export function drawBlades(frame, { colors, seed, count = 13, tall = 6, tips }) {
  const canvas = createCanvas(16, 20);
  const [dark, mid, light] = colors;
  for (let blade = 0; blade < count; blade += 1) {
    const root = { x: 2 + ((blade * 5) % 11), y: 13 + Math.floor((blade * 6) / count) };
    const height = tall + Math.floor(hash(blade, 0, seed) * 5);
    const bend = (hash(blade, 1, seed) - 0.5) * 6 + SWAY[frame];
    for (let step = 0; step < height; step += 1) {
      const x = root.x + bend * (step / height) ** 2;
      const isTip = step > height - 3;
      canvas.set(x, root.y - step, tips && isTip ? tips[blade % tips.length] : isTip ? light : mid);
      canvas.set(x + 1, root.y - step, isTip ? mid : dark);
    }
  }
  return canvas;
}

const BLOOM_SPOTS = [
  { x: 2, y: 4 },
  { x: 9, y: 2 },
  { x: 6, y: 9 },
  { x: 12, y: 9 },
  { x: 1, y: 11 },
];

export function drawBlossoms(frame, { petals, heart, stem, seed }) {
  const canvas = createCanvas(16, 16);
  BLOOM_SPOTS.forEach((spot, index) => {
    const petal = petals[Math.floor(hash(index, seed, 81) * petals.length)];
    const lean = frame === 1 && index % 2 === 0 ? 1 : 0;
    const colors = { p: petal, c: heart, q: stem[1], s: stem[0] };
    drawRows(canvas, { x: spot.x, y: spot.y + 3 }, ['.s.', 'ss.'], colors);
    drawRows(canvas, { x: spot.x + lean, y: spot.y }, ['.p.', 'pcp', 'qpq'], colors);
  });
  return canvas;
}

export function drawToadstool(frame, { cap, stem, spots, ink, seed, tiles = 2 }) {
  const size = tiles * 16;
  const canvas = createCanvas(size + 14, size + 18);
  const middle = canvas.width / 2;
  const breath = SWAY[frame] * 0.5;
  const radius = { x: size * 0.56, y: size * 0.4 };
  const capY = size * 0.52 + breath;
  const base = canvas.height - 4;
  for (let y = Math.round(capY); y < base; y += 1) {
    const half = size * 0.15 + Math.max(0, y - base + 6) * 0.5;
    for (let dx = -half; dx <= half; dx += 1) {
      canvas.set(middle + dx, y, toneAt(stem, 0.75 - ((dx + half) / (half * 2)) * 0.6));
    }
  }
  eachPixel({ width: canvas.width, height: canvas.height }, (x, y) => {
    const dx = (x + 0.5 - middle) / radius.x;
    const dy = (y + 0.5 - capY) / (y < capY ? radius.y : radius.y * 0.42);
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    if (y > capY + radius.y * 0.16) {
      canvas.set(x, y, stem[x % 3 === 0 ? 0 : 1]);
      return;
    }
    const light = 0.6 - dx * 0.28 - dy * 0.34 - (reach > 0.88 ? 0.2 : 0);
    canvas.set(x, y, toneAt(cap, light + (hash(x >> 1, y >> 1, seed) - 0.5) * 0.12));
  });
  [
    [-0.5, -0.3, 0.13],
    [0.05, -0.62, 0.16],
    [0.5, -0.2, 0.11],
    [-0.08, -0.08, 0.09],
  ].forEach(([dx, dy, share]) =>
    fillEllipse(
      canvas,
      {
        x: Math.round(middle + dx * radius.x),
        y: Math.round(capY + dy * radius.y),
        radiusX: Math.max(1, Math.round(share * size * 0.5)),
      },
      (x, y, nx, ny) => canvas.set(x, y, spots[nx + ny > 0.5 ? 0 : 1]),
    ),
  );
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 4, reach: 0.4, height: 2 + tiles * 1.5 });
}
