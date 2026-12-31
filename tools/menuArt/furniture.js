import { drawRows, eachPixel, softNoise, toneAt } from '../biomeArt/brush.js';
import { createCanvas } from '../capsuleArt/pixelCanvas.js';
import { GOLD, OUTLINE, WOOD } from './palette.js';

const PANEL = { edge: 8, middle: 64 };
const PANEL_INSIDES = {
  dark: [0x100b09, 0x15100d, 0x1a1410, 0x201813],
  raised: [0x1f1610, 0x281c14, 0x312318, 0x3b2a1c],
};
const BRACKET = ['kkkkkkk', 'kGGgggk', 'kGRgbk.', 'kggbk..', 'kgbk...', 'kgk....', 'kk.....'];
const BRACKET_COLORS = { k: OUTLINE, G: GOLD[5], g: GOLD[3], b: GOLD[2], R: GOLD[1] };

const SLOT = 24;
const SLOT_LOOKS = {
  normal: { inside: 0x120d0b, top: 0x0b0908, bottom: WOOD[4], rim: WOOD[2] },
  lit: { inside: 0x241a13, top: 0x120d0b, bottom: GOLD[2], rim: GOLD[1] },
  focus: { inside: 0x2a1d13, top: 0x150f0b, bottom: GOLD[4], rim: GOLD[4] },
};

const PLAQUE = { width: 16, height: 12 };
const GREY = { shine: 0xffffff, face: 0xe2e2e2, shade: 0xb4b4b4, edge: 0x7c7c7c };

const BEAM = { width: 64, height: 17 };
const STRIP = { width: 64, height: 12 };

const KNOB = [
  '.kkkkk.',
  'kGGggbk',
  'kGgggbk',
  'kgkkkbk',
  'kGgggbk',
  'kgkkkbk',
  'kGgggbk',
  'kgkkkbk',
  'kGgggbk',
  'kgbbbbk',
  '.kkkkk.',
];
const SWITCH_OFF = [
  '.kkkkkkkkkkkkkkkkkk.',
  'kSSsssskdddddddddddk',
  'kSssssskddddddddddik',
  'kSskkkskddddddddddik',
  'kSssssskddddddddddik',
  'kSskkkskddddddddddik',
  'kSssssskddddddddddik',
  'kssssttkdiiiiiiiiiik',
  '.kkkkkkkkkkkkkkkkkk.',
];
const METAL = { k: OUTLINE, S: 0xd8c9b4, s: 0xa39281, t: 0x75675a, d: 0x120d0b, i: 0x2c2018 };
const LAMP = { k: OUTLINE, S: 0xfff1c0, s: GOLD[4], t: GOLD[3], d: 0xc4621c, i: 0xff9a3c };

function grain(x, y, seed) {
  const streak = softNoise(x, y * 8, { cell: 16, period: 64, seed });
  return streak * 0.6 + softNoise(x, y * 8, { cell: 8, period: 64, seed: seed + 1 }) * 0.4;
}

function mirrored(rows) {
  return rows.map((row) => [...row].reverse().join(''));
}

function drawBrackets(canvas, size) {
  const far = size - BRACKET.length;
  const upsideDown = BRACKET.toReversed();
  drawRows(canvas, { x: 0, y: 0 }, BRACKET, BRACKET_COLORS);
  drawRows(canvas, { x: far, y: 0 }, mirrored(BRACKET), BRACKET_COLORS);
  drawRows(canvas, { x: 0, y: far }, upsideDown, BRACKET_COLORS);
  drawRows(canvas, { x: far, y: far }, mirrored(upsideDown), BRACKET_COLORS);
}

function drawPanel(inside) {
  const size = PANEL.middle + PANEL.edge * 2;
  const frame = [OUTLINE, WOOD[5], WOOD[3], OUTLINE];
  const canvas = createCanvas(size, size);
  eachPixel({ width: size, height: size }, (x, y) => {
    const distance = Math.min(x, y, size - 1 - x, size - 1 - y);
    const light = grain(x - PANEL.edge, y - PANEL.edge, 81);
    canvas.set(x, y, frame[distance] ?? toneAt(inside, light * (distance === 4 ? 0.4 : 0.9)));
  });
  drawBrackets(canvas, size);
  return canvas;
}

function drawSlot({ inside, top, bottom, rim }) {
  const canvas = createCanvas(SLOT, SLOT);
  const last = SLOT - 1;
  eachPixel({ width: SLOT, height: SLOT }, (x, y) => {
    const distance = Math.min(x, y, last - x, last - y);
    if (distance === 0) canvas.set(x, y, rim);
    else if (distance > 1) canvas.set(x, y, inside);
    else canvas.set(x, y, y === last - 1 ? bottom : top);
  });
  return canvas;
}

function drawPlaque() {
  const { width, height } = PLAQUE;
  const canvas = createCanvas(width, height);
  eachPixel({ width, height }, (x, y) => {
    const side = Math.min(x, width - 1 - x);
    const end = Math.min(y, height - 1 - y);
    if (side + end === 0) return;
    if (y === 0) canvas.set(x, y, GREY.shine);
    else if (y === height - 1) canvas.set(x, y, GREY.edge);
    else if (y === height - 2) canvas.set(x, y, GREY.shade);
    else canvas.set(x, y, side === 0 ? GREY.shade : GREY.face);
  });
  return canvas;
}

function beamLight(x, y, height) {
  if (y === 0) return 0.75;
  if (y === height - 3) return 0.12;
  return 0.2 + grain(x, y, 91) * 0.24 - (y / height) * 0.1;
}

function drawBeam({ width, height }) {
  const canvas = createCanvas(width, height);
  eachPixel({ width, height }, (x, y) => {
    if (y === height - 1) canvas.set(x, y, OUTLINE);
    else if (y === height - 2) canvas.set(x, y, GOLD[2]);
    else canvas.set(x, y, toneAt(WOOD, beamLight(x, y, height)));
  });
  return canvas;
}

function drawPattern(rows, colors) {
  const canvas = createCanvas(rows[0].length, rows.length);
  drawRows(canvas, { x: 0, y: 0 }, rows, colors);
  return canvas;
}

export function drawFurniture() {
  return {
    panel: drawPanel(PANEL_INSIDES.dark),
    'panel-raised': drawPanel(PANEL_INSIDES.raised),
    'slot-normal': drawSlot(SLOT_LOOKS.normal),
    'slot-lit': drawSlot(SLOT_LOOKS.lit),
    'slot-focus': drawSlot(SLOT_LOOKS.focus),
    plaque: drawPlaque(),
    beam: drawBeam(BEAM),
    strip: drawBeam(STRIP),
    knob: drawPattern(KNOB, { k: OUTLINE, G: GOLD[5], g: GOLD[4], b: GOLD[2] }),
    'switch-off': drawPattern(SWITCH_OFF, METAL),
    'switch-on': drawPattern(mirrored(SWITCH_OFF), LAMP),
  };
}
