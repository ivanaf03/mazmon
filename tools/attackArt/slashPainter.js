import { SLASH } from '../../src/game/attacks/art/slashGeometry.js';
import { ATTACK_ART } from '../../src/game/ui/theme.js';

const HALF_ARC = (SLASH.arcDegrees / 2) * (Math.PI / 180);
const SWEEPS = [
  { from: -1, to: -0.1, width: 9 },
  { from: -1, to: 1, width: 12 },
  { from: -0.4, to: 1, width: 7 },
  { from: 0.3, to: 1, width: 3 },
];
const CLAWS = [
  { radius: SLASH.radius, share: 1 },
  { radius: SLASH.radius - 14, share: 0.5 },
];

export function paintSlash(x, y, frame) {
  const { dark, mid, light } = ATTACK_ART.dark;
  const { from, to, width } = SWEEPS[frame];
  const along = (Math.atan2(y, x) / HALF_ARC - from) / (to - from);
  if (along < 0 || along > 1) return null;
  const distance = Math.hypot(x, y);
  for (const { radius, share } of CLAWS) {
    const thickness = width * share * Math.sin(Math.PI * along ** 0.7);
    const depth = radius - distance;
    if (depth < 0 || depth > thickness) continue;
    if (depth < thickness * 0.35) return light;
    return depth < thickness * 0.7 ? mid : dark;
  }
  return null;
}
