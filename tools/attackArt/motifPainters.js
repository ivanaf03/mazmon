import {
  MOTIF_BASE_Y,
  MOTIF_CELL,
  MOTIF_FRAMES,
} from '../../src/game/attacks/art/motifGeometry.js';
import { ATTACK_ART as ART } from '../../src/game/ui/theme.js';
import { distanceToStroke, insideHeart, insidePolygon, starPoints, wrap } from './shapes.js';

const FULL_TURN = Math.PI * 2;
const GROWTH = [0.45, 0.9, 1, 0.8, 0.45];
const LOOP_GROWTH = 0.85;
const FALL_HEIGHTS = [11, 4, 0, 0, 0];

function motif(paint) {
  return ({ isLoop, frame }) => {
    const moment = {
      isLoop,
      frame,
      grow: isLoop ? LOOP_GROWTH : GROWTH[frame],
      phase: (FULL_TURN * frame) / (isLoop ? MOTIF_FRAMES.loop : MOTIF_FRAMES.burst),
    };
    return (x, y) => paint(x - MOTIF_CELL.width / 2, MOTIF_BASE_Y - y, moment);
  };
}

function firstColor(parts) {
  return parts.find((color) => color !== null) ?? null;
}

const TONGUES = [
  { at: 0, tall: 23, half: 5.6, lean: 1.5, turn: 0 },
  { at: -4, tall: 14, half: 3.8, lean: -2.5, turn: 2 },
  { at: 4.2, tall: 16, half: 3.6, lean: 2.8, turn: 4 },
];

function tongueDepth(x, height, { at, tall, half, lean, turn }, { grow, phase }) {
  const along = height / (tall * grow * (1 + Math.sin(phase + turn) * 0.12));
  if (along < 0 || along > 1) return 0;
  const lick = Math.sin(along * 5 - phase + turn) * 1.7 * along + lean * along ** 2;
  const width = half * grow * Math.sin(Math.PI * (0.3 + 0.7 * along)) ** 0.9;
  return Math.max(0, 1 - Math.abs(x - at * grow - lick) / Math.max(width, 0.1)) * (1.15 - along);
}

function flamePillar(tones) {
  return motif((x, height, moment) => {
    const depth = Math.max(...TONGUES.map((tongue) => tongueDepth(x, height, tongue, moment)));
    if (depth <= 0) return null;
    if (depth > 0.5) return tones.light;
    return depth > 0.18 ? tones.mid : tones.dark;
  });
}

function spikes(tones, layout) {
  return motif((x, height, { grow }) =>
    firstColor(
      layout.map(({ at, tall, half, lean }) => {
        const top = tall * grow;
        if (height < 0 || height > top) return null;
        const side = x - at - lean * (height / top);
        const width = half * (1 - height / top);
        if (Math.abs(side) > width) return null;
        if (side < -width * 0.35) return tones.light;
        return side > width * 0.35 ? tones.dark : tones.mid;
      }),
    ),
  );
}

const roots = motif((x, height, { grow, phase }) => {
  const tones = ART.grass;
  const bend = Math.sin(phase) * 0.8;
  const blades = [
    { at: 0, tall: 20, half: 2.6, curl: 2 + bend },
    { at: -2, tall: 13, half: 2.4, curl: -7 + bend },
    { at: 2, tall: 15, half: 2.4, curl: 7 + bend },
    { at: -3, tall: 6, half: 2, curl: -6 },
    { at: 3, tall: 7, half: 2, curl: 6 },
  ];
  return firstColor(
    blades.map(({ at, tall, half, curl }) => {
      const along = height / (tall * grow);
      if (along < 0 || along > 1) return null;
      const side = x - at - curl * along ** 2;
      const width = half * (1 - along ** 2);
      if (Math.abs(side) > width) return null;
      if (Math.abs(side) < 0.5) return tones.dark;
      return side < 0 ? tones.light : tones.mid;
    }),
  );
});

const geyser = motif((x, height, { grow, phase, frame }) => {
  const tones = ART.water;
  const tall = 17 * grow;
  const drops = [-8, -5, 5, 8].map((at, index) => ({
    at,
    height: tall * (0.75 + 0.2 * Math.sin(phase + index * 2)),
  }));
  if (drops.some((spot) => Math.hypot(x - spot.at, height - spot.height) < 1.4)) return tones.light;
  if ((x / 9) ** 2 + ((height - 1.5) / 2.6) ** 2 <= 1) {
    return height > 2.2 ? tones.light : tones.mid;
  }
  if (height < 0 || height > tall - (x * x) / 6) return null;
  const width = 2.4 + 2.8 * (height / tall) ** 3;
  if (Math.abs(x) > width) return null;
  if (wrap(height + frame * 2, 5) < 1.2) return tones.light;
  return x > width * 0.4 ? tones.dark : tones.mid;
});

const strike = motif((x, height, { frame, grow, isLoop }) => {
  const tones = ART.electric;
  const side = frame % 2 === 0 ? 1 : -1;
  const top = isLoop ? 14 : 25;
  const points = [
    [3 * side, top],
    [-3 * side, top * 0.62],
    [2.5 * side, top * 0.5],
    [0, 0],
  ];
  const width = 2.1 * grow;
  const distance = distanceToStroke(points, x, height);
  if (distance < width * 0.5) return tones.light;
  if (distance < width) return tones.mid;
  const sparks = starPoints({ spikes: 6, outer: 6 * grow, inner: 2, angle: frame });
  return insidePolygon(sparks, x, (height - 1) * 1.8) ? tones.dark : null;
});

const bubbles = motif((x, height, { grow, phase, frame }) => {
  const tones = ART.poison;
  const spots = [
    { at: -5, radius: 3.6, lift: 4 },
    { at: 4, radius: 4.4, lift: 5 },
    { at: 0, radius: 2.6, lift: 11 },
  ].map((spot, index) => ({
    ...spot,
    radius: spot.radius * grow * (0.8 + 0.25 * Math.sin(phase + index * 2)),
    lift: spot.lift * grow + (index === 2 ? frame : 0),
  }));
  const spot = spots.find(({ at, radius, lift }) => Math.hypot(x - at, height - lift) <= radius);
  if (spot) {
    const shine = Math.hypot(
      x - spot.at + spot.radius * 0.4,
      height - spot.lift - spot.radius * 0.4,
    );
    if (shine < spot.radius * 0.35) return tones.light;
    return x - spot.at > spot.radius * 0.45 ? tones.dark : tones.mid;
  }
  return (x / 9) ** 2 + ((height - 1) / 2.4) ** 2 <= grow ? tones.dark : null;
});

const gust = motif((x, height, { grow, phase, frame }) => {
  const tones = ART.flying;
  const along = height / (19 * grow);
  if (along < 0 || along > 1) return null;
  const width = (2 + 7 * along) * grow;
  const across = (x - Math.sin(along * 5 + phase) * 1.8) / width;
  if (Math.abs(across) > 1) return null;
  const band = wrap(along * 4 - across * 0.35 + frame / 3, 1);
  if (band < 0.3) return tones.light;
  return band > 0.72 ? tones.dark : tones.mid;
});

const mindEye = motif((x, height, { grow, phase }) => {
  const tones = ART.psychic;
  const distance = Math.hypot(x, (height - 9) * 1.15);
  const size = 9 * grow;
  if (distance > size) return null;
  if (distance < size * 0.25) return tones.light;
  const arm = wrap(
    Math.atan2(height - 9, x) / FULL_TURN + distance / size - phase / FULL_TURN,
    0.5,
  );
  if (arm < 0.17) return tones.light;
  return arm > 0.34 ? null : tones.mid;
});

const web = motif((x, height, { grow }) => {
  const tones = ART.bug;
  const y = (height - 8) * 1.25;
  const size = 10.5 * grow;
  const angle = Math.atan2(y, x);
  const sag = 1 - 0.14 * Math.abs(Math.sin(angle * 3));
  const distance = Math.hypot(x, y) / sag;
  if (distance > size) return null;
  const isSpoke = Math.abs(Math.sin(angle * 3)) * distance < 1.3;
  const isRing = [0.55, 0.95].some((share) => Math.abs(distance - size * share) < 0.75);
  return isSpoke || isRing ? tones.light : tones.dark;
});

const boulder = motif((x, height, { frame, isLoop }) => {
  const tones = ART.rock;
  const fallen = isLoop ? 0 : FALL_HEIGHTS[frame];
  const isBroken = !isLoop && frame >= 3;
  const spread = isBroken ? (frame - 2) * 2 : 0;
  const stones = isBroken
    ? [
        { at: -4 - spread, radius: 3.4, lift: 3 },
        { at: 4 + spread, radius: 3, lift: 3 },
        { at: 0, radius: 3.6, lift: 4 + spread },
      ]
    : [{ at: 0, radius: 7.5, lift: 7 + fallen }];
  const stone = stones.find(
    ({ at, radius, lift }) =>
      Math.max(Math.abs(x - at), Math.abs(height - lift)) <= radius &&
      Math.abs(x - at) + Math.abs(height - lift) <= radius * 1.45,
  );
  if (!stone) return null;
  const facing = (x - stone.at - (height - stone.lift)) / stone.radius;
  if (facing < -0.5) return tones.light;
  return facing > 0.6 ? tones.dark : tones.mid;
});

const hand = motif((x, height, { grow, phase }) => {
  const tones = ART.ghost;
  const tall = 19 * grow;
  const sway = Math.sin(phase) * 0.8;
  const palm = tall * 0.5;
  const fingers = [-5, -1.7, 1.7, 5].map((at, index) => [
    [at * 0.6, palm],
    [at + sway, tall * (index === 0 || index === 3 ? 0.78 : 0.95)],
  ]);
  if (height < 0) return null;
  if (fingers.some((finger) => distanceToStroke(finger, x, height) < 1.3))
    return height > tall * 0.8 ? tones.light : tones.mid;
  if (Math.hypot(x / 1.15, height - palm) < 4.4 * grow) return x < -1 ? tones.mid : tones.dark;
  return Math.abs(x) < 2.6 && height < palm ? tones.dark : null;
});

const claws = motif((x, height, { grow }) => {
  const tones = ART.dark;
  const reach = 9 * grow;
  const y = height - 9;
  const marks = [-5, 0, 5].map((at) => [
    [at + reach * 0.4, reach],
    [at - reach * 0.1, 0],
    [at - reach * 0.55, -reach],
  ]);
  const nearest = Math.min(...marks.map((mark) => distanceToStroke(mark, x, y)));
  const width = 1.7 * (1 - Math.abs(y) / (reach + 3));
  if (nearest > Math.max(0.6, width)) return null;
  return nearest < width * 0.55 ? tones.light : tones.mid;
});

const heart = motif((x, height, { grow, frame, isLoop }) => {
  const tones = ART.fairy;
  const lift = isLoop ? 9 + frame : 6 + frame * 2;
  const size = 6.5 * grow;
  const y = lift - height;
  if (!insideHeart(x, y, size)) return null;
  if (Math.hypot(x + size * 0.4, y + size * 0.4) < size * 0.3) return tones.light;
  return x + y > size * 0.5 ? tones.dark : tones.mid;
});

function impact(tones, spikeCount) {
  return motif((x, height, { grow, frame }) => {
    const y = height - 9;
    const angle = Math.PI / 2 + frame * 0.2;
    const shape = (outer) =>
      insidePolygon(starPoints({ spikes: spikeCount, outer, inner: outer * 0.5, angle }), x, y);
    const size = 10.5 * grow;
    if (!shape(size)) return null;
    if (shape(size * 0.55)) return tones.light;
    return shape(size * 0.8) ? tones.mid : tones.dark;
  });
}

const blade = motif((x, height, { grow }) => {
  const tones = ART.steel;
  const tall = 21 * grow;
  if (height < 0 || height > tall) return null;
  const width = Math.min(3.4, (tall - height) * 0.5);
  if (Math.abs(x) > width) return null;
  if (Math.abs(x) < 0.6) return tones.dark;
  return x < 0 ? tones.light : tones.mid;
});

const GROUND_SPIKES = [
  { at: 0, tall: 17, half: 5, lean: 1 },
  { at: -6, tall: 10, half: 3.6, lean: -2 },
  { at: 6, tall: 12, half: 3.8, lean: 2 },
];
const ICE_SPIKES = [
  { at: 0, tall: 21, half: 3.6, lean: 0 },
  { at: -5, tall: 13, half: 3, lean: -3 },
  { at: 5, tall: 15, half: 3, lean: 3 },
];

export const MOTIF_PAINTERS = {
  normal: impact(ART.normal, 5),
  fire: flamePillar(ART.fire),
  water: geyser,
  grass: roots,
  electric: strike,
  ice: spikes(ART.ice, ICE_SPIKES),
  fighting: impact(ART.fighting, 8),
  poison: bubbles,
  ground: spikes(ART.ground, GROUND_SPIKES),
  flying: gust,
  psychic: mindEye,
  bug: web,
  rock: boulder,
  ghost: hand,
  dragon: flamePillar(ART.dragon),
  dark: claws,
  steel: blade,
  fairy: heart,
};
