import { drawRows, softNoise, toneAt } from '../biomeArt/brush.js';
import { createCanvas } from '../capsuleArt/pixelCanvas.js';
import { FLAME, GEM, IRON, OUTLINE, WOOD } from './palette.js';

const FLAME_ART = { width: 18, height: 26, frames: 8, period: 32, seeds: 3 };
const SCONCE = [
  '.kkkkkkkkk.',
  'kIiiiiiihhk',
  'kkkkkkkkkkk',
  '.khiiiihhk.',
  '..khwwWhk..',
  '..kkwwWkk..',
  '...kwwWk...',
  '.kkkwwWkkk.',
  'kIiiiiihhhk',
  '.kkkwwWkkk.',
  '...kwwWk...',
  '...kwwWk...',
  '...kwwk....',
  '....kk.....',
];
const SCONCE_COLORS = {
  k: OUTLINE,
  I: IRON[5],
  i: IRON[4],
  h: IRON[2],
  w: WOOD[5],
  W: WOOD[3],
};

function flameHeat(x, y, frame) {
  const { width, height, frames, period } = FLAME_ART;
  const rise = (height - 1 - y) / height;
  const scroll = (frame / frames) * period;
  const wobble = softNoise(x, y + scroll, { cell: 8, period, seed: 4 }) - 0.5;
  const lick = softNoise(x * 2, y * 1.5 + scroll, { cell: 8, period, seed: 6 }) - 0.5;
  const center = width / 2 - 0.5 + wobble * rise * 9;
  const body = Math.sin(Math.min(1, rise * 1.05 + 0.3) * Math.PI) ** 0.8;
  const half = Math.max(0, body * (width * 0.38)) * (1 - rise * 0.35);
  const across = half > 0 ? Math.abs(x - center) / half : 2;
  return 1.15 - across ** 1.6 * 0.75 - rise * 0.5 + lick * rise * 1.7;
}

export function drawFlames() {
  const { width, height, frames } = FLAME_ART;
  return Array.from({ length: frames }, (unused, frame) => {
    const canvas = createCanvas(width, height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const heat = flameHeat(x, y, frame);
        if (heat > 0.3) canvas.set(x, y, toneAt(FLAME, (heat - 0.3) / 0.72));
      }
    }
    return canvas;
  });
}

export function drawSconce() {
  const canvas = createCanvas(SCONCE[0].length, SCONCE.length);
  drawRows(canvas, { x: 0, y: 0 }, SCONCE, SCONCE_COLORS);
  return canvas;
}

const EYES = {
  gem: {
    colors: { a: GEM[1], b: GEM[2], c: GEM[3] },
    open: ['..b.....b..', '.bca...bca.', 'bccba.bccba', '.bba...bba.', '..a.....a..'],
    half: ['...........', '...........', 'bccba.bccba', '.bba...bba.', '...........'],
  },
  amber: {
    colors: { a: 0xb98130, b: 0xffc94d, c: 0xfff1b8, k: 0x0b0908 },
    open: ['.bbb...bbb.', 'bcbkb.bcbkb', 'bbbkb.bbbkb', '.aaa...aaa.', '...........'],
    half: ['...........', 'bbbkb.bbbkb', '.aaa...aaa.', '...........', '...........'],
  },
  crimson: {
    colors: { a: 0x8c1f22, b: 0xff4a3c, c: 0xffb3a6 },
    open: ['b.........b', 'bb.......bb', 'bcba...abcb', '.bba...abb.', '...........'],
    half: ['...........', 'b.........b', 'bba.....abb', '...........', '...........'],
  },
};

export function drawEyes() {
  return Object.fromEntries(
    Object.entries(EYES).map(([name, { colors, open, half }]) => [
      name,
      [open, half].map((rows) => {
        const canvas = createCanvas(rows[0].length, rows.length);
        drawRows(canvas, { x: 0, y: 0 }, rows, colors);
        return canvas;
      }),
    ]),
  );
}
