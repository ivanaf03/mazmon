import { drawRows } from '../biomeArt/brush.js';
import { createCanvas } from '../capsuleArt/pixelCanvas.js';
import { GEM, IRON, OUTLINE, WOOD } from './palette.js';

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
