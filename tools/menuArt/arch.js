import { drawRows, eachPixel, hash, toneAt } from '../biomeArt/brush.js';
import { ARCH } from './hallPlan.js';
import { paintLit, wallLight } from './light.js';
import { DEEP, GEM, GOLD, STONE } from './palette.js';

const VOUSSOIRS = 11;
const JAMB_COURSE = 14;
const TUNNEL = { rings: 5, shrink: 0.76, rise: 7 };
const KEYSTONE = [
  'aGGGGGGGGGGGa',
  'abggggggggGba',
  '.agbbbbbbbga.',
  '.agb..1..bga.',
  '.agb.123.bga.',
  '.agb12332bga.',
  '.agb12322bga.',
  '.agb.122.bga.',
  '..ab..1..ba..',
  '..agbbbbbga..',
  '..aggggggga..',
  '...aaaaaaa...',
];
const KEYSTONE_COLORS = {
  a: GOLD[0],
  b: GOLD[1],
  '.': undefined,
  g: GOLD[3],
  G: GOLD[4],
  1: GEM[1],
  2: GEM[2],
  3: GEM[3],
};

function archDistance(x, y, { halfWidth, springY }) {
  const dx = x + 0.5 - ARCH.x;
  return y < springY ? Math.hypot(dx, y - springY) - halfWidth : Math.abs(dx) - halfWidth;
}

function stoneRelief(x, y, distance) {
  const isRound = y < ARCH.springY;
  const angle = (Math.atan2(y - ARCH.springY, x + 0.5 - ARCH.x) + Math.PI) / Math.PI;
  const along = isRound ? angle * VOUSSOIRS : (y - ARCH.springY) / JAMB_COURSE;
  const share = along - Math.floor(along);
  const step = isRound ? VOUSSOIRS / (Math.PI * (ARCH.halfWidth + distance)) : 1 / JAMB_COURSE;
  if (share < step || distance < 1 || distance > ARCH.stones - 1) return -0.62;
  const tone = (hash(Math.floor(along), isRound ? 1 : 2, x > ARCH.x ? 3 : 4) - 0.5) * 0.24;
  if (share < step * 2 || distance > ARCH.stones - 2) return 0.45 + tone;
  if (share > 1 - step || distance < 2) return -0.25 + tone;
  return 0.2 + tone;
}

function ringOf(x, y) {
  let ring = 0;
  while (ring < TUNNEL.rings) {
    const scale = TUNNEL.shrink ** (ring + 1);
    const lift = TUNNEL.rise * (ring + 1) * 0.8;
    const inner = {
      halfWidth: ARCH.halfWidth * scale,
      springY: ARCH.baseY - (ARCH.baseY - ARCH.springY) * scale - lift,
    };
    if (archDistance(x, y, inner) > 0 || y > ARCH.baseY - lift) return { ring, scale, lift };
    ring += 1;
  }
  return { ring, scale: 0, lift: 0 };
}

function tunnelTone(x, y) {
  const { ring } = ringOf(x, y);
  const depth = 1 - ring / (TUNNEL.rings + 1);
  const isEdge = ringOf(x, y - 1).ring !== ring || ringOf(x - 1, y).ring !== ring;
  const joint = hash(Math.floor(x / 5), Math.floor(y / 6), ring) * 0.16;
  const threshold = Math.max(0, 1 - (ARCH.baseY - y) / 16) * 0.35;
  return toneAt(DEEP, depth * 0.72 + joint * depth + threshold * depth + (isEdge ? 0.12 : 0));
}

export function paintArch(canvas) {
  const reach = ARCH.halfWidth + ARCH.stones + 3;
  const top = ARCH.springY - reach;
  const area = { x: ARCH.x - reach, y: top, width: reach * 2, height: ARCH.baseY - top };
  eachPixel(area, (x, y) => {
    const distance = archDistance(x, y, ARCH);
    if (distance <= 0) canvas.set(x, y, tunnelTone(x, y));
    else if (distance <= ARCH.stones) {
      const relief = stoneRelief(x, y, distance);
      paintLit(canvas, { x, y }, { ramp: STONE, light: wallLight(x, y) * 1.35, relief, seed: 2 });
    }
  });
  const keystone = { x: ARCH.x - 6, y: ARCH.springY - ARCH.halfWidth - ARCH.stones - 1 };
  drawRows(canvas, keystone, KEYSTONE, KEYSTONE_COLORS);
}
