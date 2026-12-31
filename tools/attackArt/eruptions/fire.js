import { ATTACK_ART, ELEMENT_ART } from '../../../src/game/ui/theme.js';
import { eruption, firstColor, flying, inEllipse, nearestOf, scattered } from './kit.js';

const { dark, mid, light } = ATTACK_ART.fire;
const {
  crust: [soot, crust, ember],
  glint,
} = ELEMENT_ART.fire;
const SMOKE_FRAME = 5;
const PUFFS = 8;

const TONGUES = [
  { at: 0, reach: 1, wide: 12, tall: 60, beat: 0 },
  { at: -8, reach: -7, wide: 8, tall: 40, beat: 1.9 },
  { at: 8, reach: 8, wide: 8, tall: 45, beat: 3.4 },
  { at: -14, reach: -9, wide: 5.5, tall: 22, beat: 4.8 },
  { at: 14, reach: 9, wide: 5.5, tall: 25, beat: 0.9 },
];

function tongueReach(x, height, { at, reach, wide, tall, beat }, { grow, phase }) {
  const top = tall * grow * (1 + 0.08 * Math.sin(phase * 2 + beat));
  const share = Math.max(0, height) / top;
  if (height < -1 || share > 1) return Infinity;
  const sway = Math.sin(share * 5 - phase * 2 + beat) * 4.5 * share;
  const belly = wide * Math.min(1, grow + 0.2) * (1 - share) ** 0.75 * (0.75 + 1.1 * share);
  return Math.abs(x - at - reach * share ** 1.4 - sway) / Math.max(belly, 0.1) + share * 0.35;
}

function flameTone(x, height, pose) {
  const reach = Math.min(...TONGUES.map((tongue) => tongueReach(x, height, tongue, pose)));
  if (reach < 0.32) return glint;
  if (reach < 0.6) return light;
  if (reach < 0.88) return mid;
  return reach < 1.08 ? dark : null;
}

function poolTone(x, height, { grow }) {
  const wide = 22 * grow + 3;
  if (!inEllipse(x, height, { at: 0, up: 0, wide, tall: 5 })) return null;
  if (inEllipse(x, height, { at: 0, up: 0, wide: wide * 0.62, tall: 2.6 })) return light;
  return inEllipse(x, height, { at: 0, up: 0, wide: wide - 3, tall: 3.8 }) ? mid : ember;
}

function smokeAt({ frame, isLoop }) {
  if (isLoop || frame < SMOKE_FRAME) return [];
  const age = frame - SMOKE_FRAME;
  return Array.from({ length: PUFFS }, (unused, index) => {
    const [side, rise, weight] = scattered(index, 331);
    return {
      at: (side - 0.5) * (22 + age * 7),
      up: 18 + rise * 26 + age * 5,
      size: (4.5 + weight * 4) * (1 - age * 0.22),
    };
  });
}

export const magmaPillar = eruption((pose) => {
  const bombs = flying({ count: 14, seed: 332, spread: 27, lift: 74, size: 3.6 }, pose);
  const puffs = smokeAt(pose);
  return (x, height) => {
    const bomb = nearestOf(bombs, x, height);
    const puff = nearestOf(puffs, x, height);
    return firstColor([
      flameTone(x, height, pose),
      bomb && (bomb.depth > 0.45 ? light : mid),
      poolTone(x, height, pose),
      puff && (puff.depth > 0.45 ? crust : soot),
    ]);
  };
});
