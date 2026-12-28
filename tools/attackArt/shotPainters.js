import { ATTACK_ART as ART } from '../../src/game/ui/theme.js';
import {
  distanceToStroke,
  insideHeart,
  insidePolygon,
  ringPoints,
  rotated,
  starPoints,
  wrap,
} from './shapes.js';

const FULL_TURN = Math.PI * 2;
const LEAF_WIDTHS = [0.72, 0.5, 0.3, 0.5];
const BOULDER = [1, 0.86, 1.02, 0.84, 0.98, 0.88, 1.04];
const CLOD = [1, 0.8, 0.95, 1.05, 0.78, 0.98];
const GEAR_TEETH = 8;

function lit(tones, x, y, size) {
  const facing = (x + y) / size;
  if (facing < -0.45) return tones.light;
  return facing > 0.55 ? tones.dark : tones.mid;
}

function tapered(x, { head, tail, size }) {
  if (x > head || x < -tail) return 0;
  if (x >= 0) return size * Math.sqrt(Math.max(0, 1 - (x / head) ** 2));
  return size * (1 + x / tail);
}

function star(x, y, { size, frame, frames }) {
  const angle = -Math.PI / 2 + (FULL_TURN / 5) * (frame / frames);
  const tones = ART.normal;
  const outer = size + 1;
  if (!insidePolygon(starPoints({ spikes: 5, outer, inner: outer * 0.5, angle }), x, y))
    return null;
  if (Math.hypot(x, y) < size * 0.42) return tones.light;
  return x + y > size * 0.35 ? tones.dark : tones.mid;
}

function flame(tones, { waves, tailLength }) {
  return (x, y, { size, frame, frames }) => {
    const phase = (FULL_TURN * frame) / frames;
    const sway = x < 0 ? Math.sin(x * waves + phase) * size * 0.28 : 0;
    const tail = size * (tailLength + 0.2 * Math.cos(phase));
    const width = tapered(x, { head: size, tail, size });
    const side = Math.abs(y - sway);
    if (side >= width) return null;
    const core = tapered(x, { head: size * 0.6, tail: size * 0.9, size: size * 0.6 });
    if (side < core) return tones.light;
    return side > width * 0.72 && x < size * 0.4 ? tones.dark : tones.mid;
  };
}

function drop(x, y, { size, frame }) {
  const tones = ART.water;
  const width = tapered(x, { head: size, tail: size * (frame === 0 ? 1.8 : 1.5), size });
  if (Math.abs(y) >= width) return null;
  if (Math.hypot(x - size * 0.2, y + size * 0.35) < size * 0.42) return tones.light;
  return y > width * 0.45 ? tones.dark : tones.mid;
}

function leaf(x, y, { size, frame }) {
  const tones = ART.grass;
  const back = -size * 1.3;
  const front = size * 1.15;
  if (x < back || x > front) return null;
  const along = (x - back) / (front - back);
  const width = Math.max(0.7, size * LEAF_WIDTHS[frame] * Math.sin(Math.PI * along ** 0.8) * 1.15);
  if (along < 0.16) return Math.abs(y) < 0.7 ? tones.dark : null;
  if (Math.abs(y) > width) return null;
  if (y >= -0.1 && y < 0.9 && along < 0.85) return tones.dark;
  return y < 0 ? tones.light : tones.mid;
}

function bolt(x, y, { size, frame }) {
  const side = frame === 0 ? 1 : -1;
  const points = [
    [-1.6, 0.5],
    [-0.5, -0.55],
    [-0.15, 0.45],
    [0.95, -0.1],
  ].map(([px, py]) => [px * size, py * size * side]);
  const distance = distanceToStroke(points, x, y);
  const thickness = size * (x > 0 ? 0.34 : 0.4);
  if (distance > Math.max(1, thickness)) return null;
  if (distance < Math.max(0.55, thickness * 0.45)) return ART.electric.light;
  return y * side > 0 ? ART.electric.dark : ART.electric.mid;
}

function icicle(x, y, { size, frame }) {
  const tones = ART.ice;
  const points = [
    [1.35, 0],
    [0.1, 0.7],
    [-1.1, 0.4],
    [-1.5, 0],
    [-1.1, -0.4],
    [0.1, -0.7],
  ].map(([px, py]) => [px * size, py * size]);
  if (!insidePolygon(points, x, y)) return null;
  const glint = frame === 0 ? 0.1 : -0.7;
  if (Math.abs(x / size - glint) < 0.2) return tones.light;
  if (Math.abs(y) < 0.5) return tones.light;
  return y < 0 ? tones.mid : tones.dark;
}

function fist(x, y, { size }) {
  const tones = ART.fighting;
  const front = size * 1.05;
  const height = size * 0.92;
  const wrist = x < -size * 0.55;
  if (x > front || x < -size * 1.25) return null;
  if (Math.abs(y) > (wrist ? height * 0.62 : height)) return null;
  if (x > front - 1.2 && Math.abs(y) > height - 1.2) return null;
  if (wrist) return x < -size * 0.9 ? tones.light : tones.dark;
  const finger = wrap(y + height, (height * 2) / 4);
  if (x > size * 0.25 && finger < 0.9 && y > -height + 1) return tones.dark;
  if (x > size * 0.7) return tones.light;
  if (x < size * 0.05 && Math.abs(y - height * 0.2) < size * 0.28) return tones.light;
  return tones.mid;
}

function glob(x, y, { size, frame, frames }) {
  const tones = ART.poison;
  const phase = (FULL_TURN * frame) / frames;
  const edge = size * (0.98 + 0.1 * Math.sin(Math.atan2(y, x) * 3 + phase));
  if (Math.hypot(x, y) > edge) return null;
  const [bx, by] = rotated(x, y, phase);
  if (Math.hypot(bx - size * 0.35, by - size * 0.3) < size * 0.26) return tones.dark;
  if (Math.hypot(x + size * 0.35, y + size * 0.38) < size * 0.34) return tones.light;
  return x + y > size * 0.75 ? tones.dark : tones.mid;
}

function lump(tones, profile) {
  return (x, y, { size, frame, frames }) => {
    const angle = (FULL_TURN * frame) / frames;
    const outline = ringPoints(
      profile.map((share) => share * (size + 0.4)),
      angle,
    );
    if (!insidePolygon(outline, x, y)) return null;
    const [cx, cy] = rotated(x, y, angle);
    const crack = distanceToStroke(
      [
        [-size * 0.2, -size * 0.6],
        [size * 0.15, 0],
        [-size * 0.1, size * 0.45],
      ],
      cx,
      cy,
    );
    if (size > 5 && crack < 0.55) return tones.dark;
    return lit(tones, x, y, size);
  };
}

function tornado(x, y, { size, frame, frames }) {
  const tones = ART.flying;
  const height = (y + size) / (size * 2);
  if (height < 0 || height > 1) return null;
  const phase = (FULL_TURN * frame) / frames;
  const width = size * (1.05 - height * 0.8);
  const sway = Math.sin(height * 5 + phase) * size * 0.14;
  const across = (x - sway) / width;
  if (Math.abs(across) > 1) return null;
  const band = wrap(height * 4 + across * 0.35 - frame / frames, 1);
  if (height < 0.16) return Math.abs(across) < 0.55 ? tones.dark : tones.light;
  if (band < 0.3) return tones.light;
  return band > 0.72 ? tones.dark : tones.mid;
}

function mindOrb(x, y, { size, frame, frames }) {
  const tones = ART.psychic;
  const distance = Math.hypot(x, y);
  if (distance > size + 0.4) return null;
  if (distance < size * 0.28) return tones.light;
  const spin = Math.atan2(y, x) / FULL_TURN - frame / frames;
  const arm = wrap(spin + (distance / size) * 0.8, 0.5);
  if (arm < 0.2) return tones.light;
  return distance > size * 0.75 ? tones.dark : tones.mid;
}

function silk(x, y, { size, frame }) {
  const tones = ART.bug;
  if (Math.hypot(x, y) <= size * 0.95) {
    const thread = wrap(x + y * 0.6 + frame, 3);
    if (thread < 1) return tones.mid;
    return x < -size * 0.5 && y > 0 ? tones.dark : tones.light;
  }
  if (x > 0 || x < -size * 2.3) return null;
  const wave = Math.sin((x / size) * 3 + frame * Math.PI) * size * 0.4;
  return Math.abs(y - wave) < 0.75 ? tones.light : null;
}

function shadowOrb(x, y, { size, frame, frames }) {
  const tones = ART.ghost;
  const angle = Math.atan2(y, x);
  const phase = (FULL_TURN * frame) / frames;
  const distance = Math.hypot(x, y);
  const edge = size * (0.96 + 0.09 * Math.sin(angle * 5 - phase));
  if (distance > edge) return null;
  if (Math.hypot(x + size * 0.32, y + size * 0.36) < size * 0.2) return tones.light;
  const arm = wrap((angle - phase) / FULL_TURN + (distance / size) * 0.7, 1 / 3);
  if (distance > size * 0.42 && arm < 0.09) return tones.light;
  return distance > size * 0.72 ? tones.mid : tones.dark;
}

function dagger(x, y, { size, frame }) {
  const tones = ART.dark;
  if (Math.abs(x + size * 0.45) < 0.8) return Math.abs(y) < size * 0.6 ? tones.mid : null;
  if (x < -size * 0.45) {
    return x > -size * 1.4 && Math.abs(y) < 0.9 ? tones.dark : null;
  }
  const width = size * 0.5 * Math.min(1, (size * 1.2 - x) / size);
  if (x > size * 1.2 || Math.abs(y) > width) return null;
  if (frame === 1 && Math.abs(x - size * 0.4) < 0.8) return tones.light;
  return y < 0.2 ? tones.light : tones.mid;
}

function gear(x, y, { size, frame, frames }) {
  const tones = ART.steel;
  const distance = Math.hypot(x, y);
  const spin = Math.atan2(y, x) / FULL_TURN + frame / frames / GEAR_TEETH;
  const isTooth = wrap(spin * GEAR_TEETH, 1) < 0.5;
  if (distance > (isTooth ? size + 0.6 : size * 0.76)) return null;
  if (distance < size * 0.26) return ART.outline;
  if (distance < size * 0.48) return tones.dark;
  return lit(tones, x, y, size);
}

function charm(x, y, { size, frame }) {
  const tones = ART.fairy;
  const beat = [1, 1.1, 1, 0.9][frame];
  if (!insideHeart(x, y, (size + 0.6) * beat)) return null;
  if (Math.hypot(x + size * 0.4, y + size * 0.4) < size * 0.32) return tones.light;
  return x + y > size * 0.5 ? tones.dark : tones.mid;
}

export const SHOT_PAINTERS = {
  normal: star,
  fire: flame(ART.fire, { waves: 1.1, tailLength: 1.8 }),
  water: drop,
  grass: leaf,
  electric: bolt,
  ice: icicle,
  fighting: fist,
  poison: glob,
  ground: lump(ART.ground, CLOD),
  flying: tornado,
  psychic: mindOrb,
  bug: silk,
  rock: lump(ART.rock, BOULDER),
  ghost: shadowOrb,
  dragon: flame(ART.dragon, { waves: 0.8, tailLength: 1.4 }),
  dark: dagger,
  steel: gear,
  fairy: charm,
};
