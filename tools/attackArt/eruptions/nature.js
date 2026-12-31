import { hash } from '../../biomeArt/brush.js';
import { rampOf } from '../grounds/texture.js';
import { rotated, wrap } from '../shapes.js';
import {
  eruption,
  facetTone,
  firstColor,
  flying,
  inEllipse,
  litBall,
  nearestOf,
  scattered,
  strandTone,
  twinkle,
} from './kit.js';
import { ELEMENT_ART } from '../../../src/game/ui/theme.js';

const water = rampOf('water');
const grass = { ...rampOf('grass'), bloom: ELEMENT_ART.grass.bloom };
const ice = rampOf('ice');
const bug = { ...rampOf('bug'), wing: ELEMENT_ART.bug.wing };
const poison = rampOf('poison');
const FULL_TURN = Math.PI * 2;
const SAMPLES = 30;

function crown({ grow, phase }) {
  return Array.from({ length: 9 }, (unused, index) => ({
    at: (index - 4) * 4.4 * grow,
    up: 50 * grow - ((index - 4) / 2) ** 2 * 2.4 + Math.sin(phase * 2 + index * 2) * 1.6,
    size: 5.4 * grow,
  }));
}

function jetTone(x, height, { grow, frame }) {
  const tall = 50 * grow;
  if (height < 0 || height > tall) return null;
  const half = 6.5 + 5 * (height / tall) ** 3 + 5 * Math.max(0, 1 - height / 9) ** 2;
  if (Math.abs(x) > half * Math.min(1, grow + 0.2)) return null;
  const flow = wrap(x * 0.6 + height * 0.35 - frame * 2 + Math.sin(height * 0.4) * 1.5, 6);
  if (x < -half * 0.45) return water.light;
  if (flow < 1.4) return water.glint;
  return x > half * 0.45 ? water.dark : water.mid;
}

function splashTone(x, height, { grow, phase }) {
  const wide = 22 * grow + 3;
  if (!inEllipse(x, height, { at: 0, up: 1, wide, tall: 5.5 })) return null;
  const isRim = !inEllipse(x, height, { at: 0, up: 1, wide: wide - 2.6, tall: 3.6 });
  return isRim || Math.sin(x * 0.7 + phase) > 0.75 ? water.glint : water.mid;
}

const geyser = eruption((pose) => {
  const foam = crown(pose);
  const drops = flying({ count: 14, seed: 601, spread: 26, lift: 74, size: 2.6 }, pose);
  return (x, height) => {
    const cloud = nearestOf(foam, x, height);
    const drop = nearestOf(drops, x, height);
    return firstColor([
      drop && (drop.depth > 0.4 ? water.glint : water.light),
      cloud && (cloud.depth > 0.35 ? water.glint : water.light),
      jetTone(x, height, pose),
      splashTone(x, height, pose),
    ]);
  };
});

const WHIPS = [
  { root: -3, reach: -17, tall: 40, thick: 3.8 },
  { root: 3, reach: 18, tall: 46, thick: 4.2 },
  { root: 0, reach: 4, tall: 57, thick: 4.8 },
  { root: -7, reach: -22, tall: 20, thick: 3 },
  { root: 7, reach: 22, tall: 24, thick: 3 },
];

function whipPoints({ root, reach, tall, thick }, { grow, phase }) {
  return Array.from({ length: SAMPLES }, (unused, index) => {
    const share = index / (SAMPLES - 1);
    const curl = Math.sin(share * 5.2 + phase * 0.5) * 3.4 * share;
    return {
      at: root + (reach * share ** 1.7 + curl) * grow,
      up: tall * grow * Math.sin(share * 1.75),
      size: Math.max(1, thick * (1 - share * 0.7)),
    };
  });
}

function leafTone(x, height, { at, up }, angle) {
  const [along, across] = rotated(x - at, height - up, angle);
  const wide = 3.4 * Math.sin((Math.PI * along) / 10);
  if (along < 0 || along > 10 || Math.abs(across) > wide) return null;
  if (Math.abs(across) < 0.6) return grass.dark;
  return across > 0 ? grass.light : grass.mid;
}

function thornTone(x, height, points) {
  for (let index = 4; index < points.length - 6; index += 5) {
    const side = index % 2 === 0 ? 1 : -1;
    const { at, up, size } = points[index];
    const out = (x - at) * side - size * 0.7;
    if (out > 0 && out < 4 && Math.abs(height - up - out * 0.5) < 1.7 - out * 0.4)
      return grass.glint;
  }
  return null;
}

const thornCage = eruption((pose) => {
  const whips = WHIPS.map((whip) => whipPoints(whip, pose));
  const isOpen = pose.grow > 0.9;
  return (x, height) => {
    if (height < 0) return null;
    const [first, second, middle] = whips;
    return firstColor([
      isOpen && Math.hypot(x - middle.at(-1).at, height - middle.at(-1).up) < 1.8
        ? grass.glint
        : null,
      isOpen && Math.hypot(x - middle.at(-1).at, height - middle.at(-1).up) < 4.6
        ? grass.bloom
        : null,
      leafTone(x, height, first.at(-9), 2.5),
      leafTone(x, height, second.at(-9), 0.6),
      leafTone(x, height, middle.at(-12), 2.7),
      ...whips.map((points) => thornTone(x, height, points)),
      ...whips.toReversed().map((points) => strandTone(x, height, { points, tones: grass })),
    ]);
  };
});

const SHARDS = [
  { at: 0, wide: 7.5, tall: 58, lean: 1 },
  { at: -8, wide: 5.6, tall: 40, lean: -7 },
  { at: 9, wide: 5.8, tall: 44, lean: 7 },
  { at: -14, wide: 4.4, tall: 22, lean: -8 },
  { at: 15, wide: 4.4, tall: 24, lean: 8 },
  { at: 4, wide: 4, tall: 16, lean: 3 },
];

const crystal = eruption((pose) => {
  const isBroken = !pose.isLoop && pose.frame > 5;
  const height0 = isBroken ? 0.45 : pose.grow;
  const chips = flying({ count: 16, seed: 611, spread: 26, lift: 60, size: 4.4 }, pose);
  return (x, height) => {
    const chip = isBroken ? nearestOf(chips, x, height) : null;
    const front = SHARDS.toReversed().map((shard) =>
      facetTone(
        x,
        height,
        { ...shard, tall: shard.tall * height0, lean: shard.lean * height0 },
        ice,
      ),
    );
    const isGlinting = twinkle(x, height, { at: -5, up: 44 * height0, size: 9 });
    return firstColor([
      chip && (x < chip.at ? ice.glint : ice.mid),
      isGlinting && pose.frame % 2 === 0 ? ice.glint : null,
      ...front,
    ]);
  };
});

function swarm({ phase, grow }) {
  return Array.from({ length: 13 }, (unused, index) => {
    const spin = phase + (index / 13) * FULL_TURN * 3;
    const wide = (10 + hash(index, 0, 621) * 14) * grow;
    return {
      at: Math.cos(spin) * wide,
      up: 6 + index * 4 * grow + Math.sin(spin) * 3,
      isBehind: Math.sin(spin) > 0,
    };
  });
}

function insectTone(x, height, { at, up }) {
  const dx = Math.abs(x - at);
  const dy = height - up;
  if (dx < 1.6 && Math.abs(dy) < 2.2) return Math.floor(dy + 8) % 2 === 0 ? bug.deep : bug.mid;
  return dx < 4 && dy > 0 && dy < 2.8 && dx + dy < 5 ? bug.wing : null;
}

function stingerTone(x, height, { grow }) {
  const tall = 58 * grow;
  if (height < 0 || height > tall) return null;
  const share = height / tall;
  const side = x - Math.sin(share * 2.4) * 4;
  const half = 8.5 * (1 - share) ** 0.75;
  if (Math.abs(side) > half) return null;
  if (share > 0.72) return side < 0 ? bug.glint : bug.light;
  const isBand = wrap(height + (side * side) / 14, 11) < 4;
  if (isBand) return side < -half * 0.3 ? bug.dark : bug.shade;
  if (side < -half * 0.35) return bug.light;
  return side > half * 0.45 ? bug.dark : bug.mid;
}

const stinger = eruption((pose) => {
  const bugs = swarm(pose);
  return (x, height) =>
    firstColor([
      ...bugs.filter(({ isBehind }) => !isBehind).map((insect) => insectTone(x, height, insect)),
      stingerTone(x, height, pose),
      ...bugs.filter(({ isBehind }) => isBehind).map((insect) => insectTone(x, height, insect)),
    ]);
});

function slimeColumn({ grow, phase }) {
  return Array.from({ length: 12 }, (unused, index) => ({
    at: Math.sin(index * 1.3 + phase) * (3.4 - index * 0.1),
    up: 1 + index * 4 * grow,
    size: (12 - index * 0.62) * Math.min(1, grow + 0.15) * (index > 8 ? 1.12 : 1),
  }));
}

function risingBubbles({ phase, grow, isLoop, share }) {
  return Array.from({ length: 9 }, (unused, index) => {
    const [side, start, weight] = scattered(index, 631);
    const age = (start + (isLoop ? phase / FULL_TURN : share)) % 1;
    return {
      at: (side - 0.5) * 46,
      up: 6 + age * 52 * grow,
      size: 1.8 + weight * 2.8 * (1 - age * 0.4),
    };
  });
}

const toxicBurst = eruption((pose) => {
  const slime = slimeColumn(pose);
  const bubbles = risingBubbles(pose);
  return (x, height) => {
    if (height < -4) return null;
    const body = nearestOf(slime, x, height);
    const isPool = inEllipse(x, height, { at: 0, up: 1, wide: 21 * pose.grow + 3, tall: 5 });
    return firstColor([
      ...bubbles.map((bubble) => litBall(x, height, bubble, poison)),
      body && body.depth < 0.12 ? poison.light : null,
      body && x < body.at - body.size * 0.35 && body.depth < 0.45 ? poison.light : null,
      body && (x > body.at + body.size * 0.3 ? poison.dark : poison.mid),
      isPool ? (height > 2 ? poison.mid : poison.dark) : null,
    ]);
  };
});

export const NATURE_ERUPTIONS = {
  water: geyser,
  grass: thornCage,
  ice: crystal,
  bug: stinger,
  poison: toxicBurst,
};
