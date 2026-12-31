import { ELEMENT_ART } from '../../../src/game/ui/theme.js';
import { hash, softNoise } from '../../biomeArt/brush.js';
import { rampOf } from '../grounds/texture.js';
import { rotated } from '../shapes.js';
import {
  eruption,
  firstColor,
  flying,
  inEllipse,
  litBall,
  nearestOf,
  sparkleTone,
  sparklesAround,
  strandTone,
} from './kit.js';

const psychic = rampOf('psychic');
const ghost = rampOf('ghost');
const dragon = rampOf('dragon');
const dark = { ...rampOf('dark'), blood: ELEMENT_ART.dark.blood };
const fairy = { ...rampOf('fairy'), heart: ELEMENT_ART.fairy.heart };
const FULL_TURN = Math.PI * 2;
const NOISE = 64;

function haloTone(x, height, { up, wide, tall, isFront }) {
  const reach = Math.hypot(x / wide, (height - up) / tall);
  if (reach > 1.1 || reach < 0.84 || height < up === !isFront) return null;
  if (reach > 1.03) return psychic.dark;
  return x < 0 ? psychic.glint : psychic.light;
}

function eyeTone(x, height, { up, size, phase }) {
  const look = Math.sin(phase) * size * 0.25;
  if (Math.hypot(x - look, height - up) < size * 0.24) return psychic.deep;
  if (Math.hypot(x - look, height - up) < size * 0.48) return psychic.mid;
  const lid = size * 0.72 * Math.sqrt(Math.max(0, 1 - (x / (size * 0.95)) ** 2));
  if (Math.abs(height - up) < lid && Math.abs(x) < size * 0.95) return psychic.glint;
  return null;
}

const mindEye = eruption((pose) => {
  const { grow, phase, frame } = pose;
  const up = 32;
  const size = 14 * grow;
  const rings = [0, 1, 2].map((index) => ({
    up: up + (index - 1) * 14 * grow,
    wide: (22 + 3 * Math.sin(phase + index * 2.1)) * grow,
    tall: (5 + 1.6 * Math.sin(phase * 2 + index)) * grow,
  }));
  const motes = sparklesAround({ count: 5, seed: 701, phase, grow });
  return (x, height) =>
    firstColor([
      ...rings.map((ring) => haloTone(x, height, { ...ring, isFront: true })),
      eyeTone(x, height, { up, size, phase }),
      litBall(x, height, { at: 0, up, size: size * 1.12 }, psychic),
      sparkleTone(x, height, motes, frame % 2 === 0 ? psychic.glint : psychic.light),
      ...rings.map((ring) => haloTone(x, height, { ...ring, isFront: false })),
    ]);
});

const FINGERS = [
  { root: -9, reach: -14, tall: 17, thick: 3.4 },
  { root: -4.5, reach: -6, tall: 25, thick: 3.6 },
  { root: 1.5, reach: 1, tall: 28, thick: 3.7 },
  { root: 7, reach: 8, tall: 23, thick: 3.5 },
  { root: 10, reach: 17, tall: 9, thick: 3.4 },
];

function fingerPoints({ root, reach, tall, thick }, { lift, phase, close }) {
  return Array.from({ length: 16 }, (unused, index) => {
    const share = index / 15;
    const bend = Math.sin(share * Math.PI) * (root < 0 ? -3 : 3);
    return {
      at: root + reach * share * (1 - close * share) + bend + Math.sin(phase + share * 3) * 0.6,
      up: lift + 6 + tall * share * (1 - close * 0.3 * share),
      size: Math.max(0.9, thick * (1 - share ** 3 * 0.85)),
    };
  });
}

function wispTone(x, height, { grow, phase }) {
  if (height < -2 || height > 30 * grow) return null;
  const sway = Math.sin(height * 0.22 + phase) * 3;
  const half = (17 - height * 0.42) * grow + 3 * Math.sin(height * 0.6 - phase * 2);
  if (Math.abs(x - sway) > half) return null;
  const noise = softNoise(x + 28, height * 1.4 + 8, { cell: 8, period: NOISE, seed: 711 });
  return noise > 0.55 ? ghost.dark : ghost.shade;
}

const graveHand = eruption((pose) => {
  const { grow, phase, isLoop, frame } = pose;
  const lift = 28 * grow - 8;
  const close = isLoop ? 0.3 + Math.sin(phase) * 0.2 : [0, 0, 0.1, 0.3, 0.7, 0.9, 1, 1][frame];
  const fingers = FINGERS.map((finger) => fingerPoints(finger, { lift, phase, close }));
  const tips = fingers.map((points) => ({ ...points.at(-1), size: 2 }));
  const arm = Array.from({ length: 14 }, (unused, index) => ({
    at: Math.sin(index * 0.3 + phase) * 1.2,
    up: (lift * index) / 13,
    size: 7 - index * 0.12,
  }));
  const isOpen = close < 0.8;
  return (x, height) => {
    if (height < -2) return null;
    const palm = { at: 0, up: lift + 4, wide: 12.5, tall: 9.5 };
    return firstColor([
      nearestOf(tips, x, height) ? ghost.light : null,
      isOpen && inEllipse(x, height, { ...palm, wide: 1.7, tall: 3.2 }) ? ghost.deep : null,
      isOpen && inEllipse(x, height, { ...palm, wide: 6, tall: 3.4 }) ? ghost.glint : null,
      ...fingers.map((points) => strandTone(x, height, { points, tones: ghost })),
      inEllipse(x, height, palm) ? (x < -5 ? ghost.light : x > 6 ? ghost.dark : ghost.mid) : null,
      strandTone(x, height, { points: arm, tones: ghost }),
      wispTone(x, height, pose),
    ]);
  };
});

function flameLevel(x, height, { grow, phase, frame }) {
  const tall = 62 * grow;
  if (height < -2 || height > tall) return null;
  const share = Math.max(0, height) / tall;
  const sway = Math.sin(share * 5 - phase * 2) * 5 * share;
  const tongue = softNoise(x + 28, height * 0.8 + 60 - frame * 8, {
    cell: 8,
    period: NOISE,
    seed: 721,
  });
  const half =
    (17 * (1 - share) ** 0.6 * (0.75 + 0.5 * Math.sin(share * 3)) + tongue * 7 - 2) * grow;
  const reach = Math.abs(x - sway) / Math.max(half, 0.1);
  return reach > 1 ? null : { reach, share };
}

function spiralTone(x, height, { grow, phase }) {
  const tall = 58 * grow;
  if (height < 4 || height > tall) return null;
  const share = height / tall;
  const turn = share * 9 - phase * 2;
  const at = Math.sin(turn) * (19 - share * 7) * grow;
  if (Math.cos(turn) < -0.2) return null;
  const thick = 2.6 * (1 - share * 0.4);
  if (Math.abs(x - at) > thick) return null;
  return x < at ? dragon.glint : dragon.light;
}

const dragonfire = eruption((pose) => {
  const embers = flying({ count: 12, seed: 722, spread: 26, lift: 72, size: 2.8 }, pose);
  return (x, height) => {
    const flame = flameLevel(x, height, pose);
    const ember = nearestOf(embers, x, height);
    return firstColor([
      spiralTone(x, height, pose),
      flame && flame.reach < 0.34 - flame.share * 0.2 ? dragon.glint : null,
      flame && flame.reach < 0.62 - flame.share * 0.3 ? dragon.light : null,
      flame && flame.reach < 0.84 ? dragon.mid : null,
      flame ? dragon.dark : null,
      ember && dragon.light,
    ]);
  };
});

const GASHES = [
  { at: -13, starts: 0 },
  { at: 0, starts: 1 },
  { at: 13, starts: 2 },
];

function gashTone(x, height, { at, starts }, { frame, isLoop }) {
  const age = isLoop ? 3 : frame - starts;
  if (age < 0) return null;
  const [along, across] = rotated(x - at, height - 30, 1.18);
  const length = 32 * Math.min(1, 0.55 + age * 0.3);
  const bow = across + (along / 14) ** 2 * 2.4 - 2;
  const fade = isLoop
    ? 0.7 + 0.12 * Math.sin(frame * 1.6)
    : Math.max(0, 1 - Math.max(0, age - 2) * 0.22);
  const wide = 5.4 * fade * (1 - (along / length) ** 2);
  if (Math.abs(along) > length || Math.abs(bow) > wide) return null;
  if (Math.abs(bow) < wide * 0.34) return dark.glint;
  return Math.abs(bow) < wide * 0.7 ? dark.light : dark.blood;
}

function shadowPuffs({ grow, phase }) {
  return Array.from({ length: 11 }, (unused, index) => ({
    at: (index - 5) * 4.6 * grow,
    up: 2 + hash(index, 0, 731) * 8 * grow + Math.sin(phase + index) * 1.4,
    size: (5 + hash(index, 1, 731) * 4) * Math.min(1, grow + 0.2),
  }));
}

const nightClaws = eruption((pose) => {
  const puffs = shadowPuffs(pose);
  return (x, height) => {
    const puff = nearestOf(puffs, x, height);
    return firstColor([
      ...GASHES.map((gash) => gashTone(x, height, gash, pose)),
      puff && (puff.depth > 0.5 ? dark.dark : dark.shade),
    ]);
  };
});

function petalTone(x, height, { up, turn, reach, wide }) {
  const [along, across] = rotated(x, height - up, turn);
  const share = along / reach;
  if (share < 0 || share > 1) return null;
  const half = wide * Math.sin(Math.PI * share ** 0.75) * (share > 0.94 ? 0.8 : 1);
  if (Math.abs(across) > half) return null;
  if (Math.abs(across) < 0.7 && share < 0.7) return fairy.dark;
  if (share > 0.78) return fairy.glint;
  return across > 0 ? fairy.light : fairy.mid;
}

const moonBlossom = eruption((pose) => {
  const { grow, phase, isLoop } = pose;
  const up = 30;
  const spin = phase * (isLoop ? 0.31 : 0.4);
  const petals = (count, reach, offset) =>
    Array.from({ length: count }, (unused, index) => ({
      up,
      turn: spin + offset + (index / count) * FULL_TURN,
      reach: reach * grow,
      wide: 7 * grow,
    }));
  const inner = petals(5, 17, 0.63);
  const outer = petals(5, 27, 0);
  const stars = sparklesAround({ count: 6, seed: 741, phase, grow });
  return (x, height) =>
    firstColor([
      Math.hypot(x, height - up) < 4.4 * grow ? fairy.heart : null,
      ...inner.map((petal) => petalTone(x, height, petal)),
      ...outer.map((petal) => petalTone(x, height, petal)),
      sparkleTone(x, height, stars, fairy.glint),
    ]);
});

export const SPIRIT_ERUPTIONS = {
  psychic: mindEye,
  ghost: graveHand,
  dragon: dragonfire,
  dark: nightClaws,
  fairy: moonBlossom,
};
