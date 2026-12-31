import {
  createCanvas,
  fillEllipse,
  fillRect,
  outline,
  shadeRect,
} from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from '../brush.js';
import { castShadow } from './rock.js';

function tonesOf(ramp, step = 0) {
  return { light: ramp[4 - step], mid: ramp[3 - step], dark: ramp[1] };
}

export function paintColumn(canvas, { x, y, width, height }, { ramp, flutes = 3 }) {
  eachPixel({ x, y, width, height }, (px, py, column) => {
    const across = (column + 0.5) / width;
    const flute = flutes && column % flutes === flutes - 1 ? -0.18 : 0;
    const gloss = across > 0.18 && across < 0.32 ? 0.15 : 0;
    canvas.set(px, py, toneAt(ramp, 0.8 - Math.abs(across - 0.28) * 0.85 + flute + gloss));
  });
}

export function drawPillar({ ramp, ink, broken = false, moss, seed = 1 }) {
  const canvas = createCanvas(24, 44);
  const top = broken ? 16 : 7;
  paintColumn(canvas, { x: 6, y: top, width: 12, height: 36 - top }, { ramp });
  if (broken) {
    for (let x = 6; x < 18; x += 1) {
      const chip = Math.floor(hash(x >> 1, 0, seed) * 6);
      for (let y = top; y < top + chip; y += 1) canvas.clear(x, y);
      canvas.set(x, top + chip, ramp[4]);
    }
  } else shadeRect(canvas, { x: 3, y: 2, width: 18, height: 6 }, tonesOf(ramp));
  shadeRect(canvas, { x: 3, y: 35, width: 18, height: 6 }, tonesOf(ramp, 1));
  if (moss) {
    for (let index = 0; index < 16; index += 1) {
      const x = 4 + Math.floor(hash(index, 1, seed) * 15);
      const y = 20 + Math.floor(hash(index, 2, seed) * 19);
      if (canvas.alphaAt(x, y)) fillRect(canvas, { x, y, width: 2, height: 1 }, moss[index % 2]);
    }
  }
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 3, reach: 0.46, height: 3 });
}

export function drawBlockStone({ ramp, ink, size, glyph, glyphColors, rise = 10 }) {
  const canvas = createCanvas(size.width, size.height + rise);
  const face = { x: 1, y: size.height - 2, width: size.width - 2, height: rise + 1 };
  shadeRect(canvas, { x: 1, y: 1, width: size.width - 2, height: size.height - 2 }, tonesOf(ramp));
  eachPixel(face, (x, y, column, row) =>
    canvas.set(x, y, toneAt(ramp, 0.42 - row * 0.02 - (x % 8 === 0 ? 0.12 : 0))),
  );
  if (glyph) {
    const left = Math.round((size.width - glyph[0].length) / 2);
    const top = Math.round((size.height - glyph.length) / 2);
    drawRows(canvas, { x: left, y: top }, glyph, glyphColors);
  }
  outline(canvas, ink);
  return canvas;
}

export function drawGrave({ ramp, ink, mark, seed, moss }) {
  const canvas = createCanvas(22, 26);
  eachPixel({ x: 4, y: 3, width: 14, height: 19 }, (x, y, column, row) => {
    const corner = row < 5 && Math.hypot(column - 6.5, row - 6) > 7;
    if (corner) return;
    const grain = (hash(x, y >> 1, seed) - 0.5) * 0.16;
    canvas.set(x, y, toneAt(ramp, 0.72 - (column / 14) * 0.4 + grain));
  });
  drawRows(canvas, { x: 8, y: 8 }, ['..m...', '.mmm..', '..m...', '..m...', '......', 'mmmmm.'], {
    m: mark,
  });
  fillRect(canvas, { x: 2, y: 20, width: 18, height: 3 }, ramp[1]);
  fillRect(canvas, { x: 2, y: 20, width: 18, height: 1 }, ramp[3]);
  if (moss) [3, 5, 6, 14, 15].forEach((x) => canvas.set(x + 1, 20 - (x % 3), moss));
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 3, reach: 0.48, height: 3 });
}

export function drawRuneRing(frame, { stone, glow, size = 48, marks = 8, rings = [0.92, 0.66] }) {
  const canvas = createCanvas(size, size);
  const middle = (size - 1) / 2;
  const lit = [0, 1, 2, 1][frame % 4];
  eachPixel({ width: size, height: size }, (x, y) => {
    const dx = (x - middle) / middle;
    const dy = (y - middle) / middle;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const isLine = rings.some((ring) => Math.abs(reach - ring) < 1.1 / middle);
    const angle = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) * marks;
    const isSpoke = reach < rings[0] && reach > rings[1] && Math.abs((angle % 1) - 0.5) < 0.07;
    if (isLine || isSpoke) canvas.set(x, y, glow[lit]);
    else canvas.set(x, y, toneAt(stone, 0.5 - (dx + dy) * 0.18 + (hash(x, y, 5) - 0.5) * 0.12));
  });
  return canvas;
}

export function paintOrb(canvas, { x, y, radius }, ramp) {
  fillEllipse(canvas, { x, y, radiusX: radius }, (px, py, nx, ny) => {
    const shine = nx < -0.25 && nx > -0.65 && ny < -0.25 && ny > -0.7;
    canvas.set(px, py, shine ? ramp.at(-1) : toneAt(ramp, 0.55 - (nx + ny) * 0.3));
  });
}

export function drawCrate({ ramp, ink, metal }) {
  const canvas = createCanvas(16, 16);
  shadeRect(canvas, { x: 1, y: 1, width: 14, height: 14 }, tonesOf(ramp));
  fillRect(canvas, { x: 3, y: 3, width: 10, height: 10 }, ramp[2]);
  for (let step = 0; step < 10; step += 1) {
    canvas.set(3 + step, 3 + step, ramp[4]);
    canvas.set(4 + step, 3 + step, ramp[1]);
  }
  [
    [1, 1],
    [13, 1],
    [1, 13],
    [13, 13],
  ].forEach(([x, y]) => fillRect(canvas, { x, y, width: 2, height: 2 }, metal));
  return outline(canvas, ink);
}

export function drawUrn({ ramp, ink, band }) {
  const canvas = createCanvas(16, 16);
  const halves = [3, 3, 2, 3, 5, 6, 6, 6, 6, 5, 4, 3, 3];
  halves.forEach((half, row) =>
    eachPixel({ x: 8 - half, y: 2 + row, width: half * 2, height: 1 }, (x, y, column) => {
      const level = 0.85 - (column / (half * 2)) * 0.75;
      canvas.set(x, y, row === 6 || row === 8 ? band : toneAt(ramp, level));
    }),
  );
  return outline(canvas, ink);
}
