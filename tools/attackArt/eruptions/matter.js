import { ELEMENT_ART } from '../../../src/game/ui/theme.js';
import { hash } from '../../biomeArt/brush.js';
import { rampOf } from '../grounds/texture.js';
import { distanceToStroke, insidePolygon, rotated, starPoints, wrap } from '../shapes.js';
import { eruption, facetTone, firstColor, flying, inEllipse, nearestOf } from './kit.js';

const normal = rampOf('normal');
const electric = rampOf('electric');
const fighting = rampOf('fighting');
const ground = rampOf('ground');
const rock = rampOf('rock');
const steel = { ...rampOf('steel'), spark: ELEMENT_ART.steel.spark };
const SKY = 66;

function star(x, height, { up, outer, inner, spikes, angle }) {
  return insidePolygon(starPoints({ spikes, outer, inner, angle }), x, height - up);
}

const clash = eruption((pose) => {
  const { grow, phase } = pose;
  const angle = phase * 0.25;
  const chips = flying({ count: 9, seed: 641, spread: 30, lift: 56, size: 5 }, pose);
  const layer = (outer, inner) => ({
    up: 28,
    outer: outer * grow,
    inner: inner * grow,
    spikes: 11,
    angle,
  });
  return (x, height) => {
    const chip = chips.some(({ at, up, size, roll }) =>
      insidePolygon(
        starPoints({ spikes: 5, outer: size, inner: size * 0.45, angle: roll * 6 + phase }),
        x - at,
        height - up - 10,
      ),
    );
    return firstColor([
      star(x, height, layer(13, 7)) ? normal.glint : null,
      star(x, height, layer(20, 11)) ? normal.light : null,
      star(x, height, layer(27, 15)) ? normal.mid : null,
      chip ? normal.light : null,
    ]);
  };
});

function boltPath(seed, { top, spread, end = 0 }) {
  const joints = 7;
  return Array.from({ length: joints + 1 }, (unused, index) => {
    const share = index / joints;
    const isEnd = index === joints;
    const jag = (hash(index, seed, 651) - 0.5) * 2 * spread + (index % 2 === 0 ? 4 : -4);
    return [isEnd ? end : jag * (1 - share * 0.4), top * (1 - share)];
  });
}

function branchOf(path, seed) {
  const [x, y] = path[3];
  const side = seed % 2 === 0 ? 1 : -1;
  return [
    [x, y],
    [x + side * 8, y - 7],
    [x + side * 7, y - 13],
    [x + side * 16, y - 22],
  ];
}

const thunder = eruption((pose) => {
  const { frame, isLoop, grow } = pose;
  const top = isLoop ? 34 : SKY;
  const main = boltPath(frame, { top, spread: 6 });
  const twig = branchOf(main, frame);
  const thin = isLoop ? 0.7 : Math.max(0.35, grow);
  const sparks = flying({ count: 10, seed: 652, spread: 28, lift: 42, size: 2.6 }, pose);
  const burstAt = (outer) => ({ up: 3, outer, inner: outer * 0.45, spikes: 9, angle: frame });
  return (x, height) => {
    const core = distanceToStroke(main, x, height) / thin;
    const arm = distanceToStroke(twig, x, height) / thin;
    const spark = nearestOf(sparks, x, height);
    return firstColor([
      core < 1.7 || arm < 0.9 ? electric.glint : null,
      star(x, height, burstAt(8 * grow)) ? electric.glint : null,
      core < 3.6 || arm < 2.2 ? electric.light : null,
      core < 5.4 || arm < 3.3 ? electric.mid : null,
      star(x, height, burstAt(18 * grow)) ? electric.mid : null,
      spark && electric.light,
    ]);
  };
});

function boxTone(x, height, { at, up, wide, tall, round }) {
  const dx = Math.max(0, Math.abs(x - at) - wide + round);
  const dy = Math.max(0, Math.abs(height - up) - tall + round);
  if (Math.hypot(dx, dy) > round) return null;
  if (x < at - wide * 0.35 || height > up + tall * 0.55) return fighting.light;
  return x > at + wide * 0.5 || height < up - tall * 0.6 ? fighting.dark : fighting.mid;
}

function fistTone(x, height, lift) {
  const at = height - lift;
  const knuckles = [-11.5, -4, 3.5, 11].map((side, index) =>
    boxTone(x, at, {
      at: side,
      up: 22 + (index === 1 || index === 2 ? 1.5 : 0),
      wide: 3.9,
      tall: 7,
      round: 3,
    }),
  );
  return firstColor([
    boxTone(x, at, { at: 2, up: 8.5, wide: 12, tall: 4, round: 3.5 }),
    ...knuckles,
    boxTone(x, at, { at: 0, up: 9, wide: 14.5, tall: 10, round: 5 }),
  ]);
}

function auraTone(x, height, { phase, lift }) {
  if (height < 0 || height > lift + 8) return null;
  const half = 9 + 3 * Math.sin(height * 0.5 + phase * 2) + Math.max(0, 8 - height);
  if (Math.abs(x) > half) return null;
  const streak = Math.sin(x * 0.9 + phase * 3);
  if (streak > 0.4) return fighting.light;
  return Math.abs(x) < half * 0.6 ? fighting.mid : fighting.dark;
}

function impactRay(x, height, up) {
  const angle = Math.atan2(height - up, x);
  const reach = Math.hypot(x, height - up);
  return reach > 21 && reach < 27 && height > up && Math.sin(angle * 9) > 0.72;
}

const risingFist = eruption((pose) => {
  const lift = 32 * pose.grow - 4;
  const isPeak = pose.isLoop ? false : pose.frame > 1 && pose.frame < 5;
  return (x, height) =>
    firstColor([
      height > 0 ? fistTone(x, height, lift) : null,
      isPeak && impactRay(x, height, lift + 12) ? fighting.glint : null,
      auraTone(x, height, { ...pose, lift }),
    ]);
});

const PILLARS = [
  { at: 0, wide: 8.5, tall: 54, lean: 2, cut: 0.62 },
  { at: -11, wide: 6.5, tall: 36, lean: -6, cut: 0.6 },
  { at: 12, wide: 6.5, tall: 40, lean: 6, cut: 0.6 },
  { at: -19, wide: 4.6, tall: 18, lean: -4, cut: 0.6 },
  { at: 20, wide: 4.6, tall: 19, lean: 4, cut: 0.6 },
];

function dust({ grow, phase }) {
  return Array.from({ length: 9 }, (unused, index) => ({
    at: (index - 4) * 5.4,
    up: 1 + Math.sin(index * 2 + phase) * 1.4,
    size: (4 + hash(index, 0, 661) * 3) * Math.min(1, grow + 0.3),
  }));
}

const earthSpikes = eruption((pose) => {
  const clouds = dust(pose);
  const clods = flying({ count: 13, seed: 662, spread: 27, lift: 66, size: 3.6 }, pose);
  const grow = pose.grow;
  return (x, height) => {
    const cloud = nearestOf(clouds, x, height);
    const clod = nearestOf(clods, x, height);
    const spikes = PILLARS.toReversed().map((pillar) => {
      const shape = { ...pillar, tall: pillar.tall * grow, lean: pillar.lean * grow };
      const tone = facetTone(x, height, shape, ground);
      const layer = wrap(height + x * 0.35, 10) < 1.6 && height < shape.tall * 0.62;
      return tone && layer ? ground.shade : tone;
    });
    return firstColor([
      cloud && (cloud.depth > 0.4 ? ground.glint : ground.light),
      ...spikes,
      clod && (clod.depth > 0.4 ? ground.mid : ground.dark),
    ]);
  };
});

function boulderTone(x, height, { up, size, roll }) {
  const [dx, dy] = rotated(x, height - up, roll);
  const angle = Math.atan2(dy, dx);
  const facet = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 8);
  const edge = size * (0.88 + 0.12 * Math.cos(wrap(angle, Math.PI / 4) - Math.PI / 8));
  const reach = Math.hypot(dx, dy);
  if (reach > edge * (0.92 + hash(facet, 0, 671) * 0.12)) return null;
  const crack = Math.abs(dx * 0.6 + dy + Math.sin(dx * 0.7) * 2 - 2) < 0.8 && dx > -size * 0.6;
  if (crack) return rock.shade;
  const light =
    (height - up - x) / size + (hash(facet, reach > size * 0.55 ? 1 : 2, 672) - 0.5) * 0.7;
  if (light > 0.85) return rock.glint;
  if (light > 0.3) return rock.light;
  return light > -0.45 ? rock.mid : rock.dark;
}

function chunkAt(chunks, x, height) {
  return chunks.find(({ at, up, size, roll }) =>
    insidePolygon(
      starPoints({ spikes: 3, outer: size, inner: size * 0.66, angle: roll * 6 }),
      x - at,
      height - up,
    ),
  );
}

const boulderDrop = eruption((pose) => {
  const { frame, isLoop } = pose;
  const drop = [44, 27, 17, 15][frame] ?? 15;
  const isWhole = isLoop || frame < 4;
  const size = isLoop ? 15 : 17;
  const chips = flying({ count: 13, seed: 673, spread: 32, lift: 42, size: 8 }, pose);
  const clouds = dust(pose);
  return (x, height) => {
    const chip = isWhole ? null : chunkAt(chips, x, height);
    const cloud = frame > 1 || isLoop ? nearestOf(clouds, x, height) : null;
    const up = isLoop ? 13 + Math.abs(Math.sin(pose.phase)) * 2 : drop;
    return firstColor([
      cloud && cloud.depth > 0.3 && height < 4 ? rock.light : null,
      isWhole ? boulderTone(x, height, { up, size, roll: frame * 0.5 }) : null,
      chip && (x - chip.at < height - chip.up ? rock.light : rock.dark),
      cloud && rock.mid,
    ]);
  };
});

function bladeTone(x, height, { at, tall, half, lean }) {
  const [dx, dy] = rotated(x - at, height, lean);
  if (dy < -3 || dy > tall) return null;
  const point = tall - 11;
  const reach = dy > point ? (half * (tall - dy)) / 11 : half;
  if (Math.abs(dx) > reach) return null;
  if (Math.abs(dx) < 0.9 && dy < point) return steel.shade;
  if (dx < 0) return dx < -reach + 1.3 ? steel.glint : steel.light;
  return dx > reach - 1.3 ? steel.dark : steel.mid;
}

const greatSwords = eruption((pose) => {
  const { grow, frame } = pose;
  const sparks = flying({ count: 14, seed: 681, spread: 30, lift: 60, size: 2.4 }, pose);
  const shineAt = 12 + frame * 9;
  return (x, height) => {
    const spark = nearestOf(sparks, x, height);
    const main = bladeTone(x, height, { at: 0, tall: 61 * grow, half: 7.5, lean: 0 });
    const isShining = main && Math.abs(height - shineAt - x * 0.6) < 2.4;
    return firstColor([
      isShining ? steel.glint : main,
      bladeTone(x, height, { at: -10, tall: 42 * grow, half: 5, lean: 0.24 }),
      bladeTone(x, height, { at: 10, tall: 42 * grow, half: 5, lean: -0.24 }),
      spark && (spark.depth > 0.4 ? steel.glint : steel.spark),
      inEllipse(x, height, { at: 0, up: 0, wide: 20 * grow + 3, tall: 3.4 }) ? steel.dark : null,
    ]);
  };
});

export const MATTER_ERUPTIONS = {
  normal: clash,
  electric: thunder,
  fighting: risingFist,
  ground: earthSpikes,
  rock: boulderDrop,
  steel: greatSwords,
};
