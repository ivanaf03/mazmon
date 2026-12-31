import { ERUPTION } from '../../src/game/attacks/art/elementGeometry.js';
import { ATTACK_ART as ART, ELEMENT_ART } from '../../src/game/ui/theme.js';
import { magmaPillar } from './eruptions/fire.js';
import { MATTER_ERUPTIONS } from './eruptions/matter.js';
import { NATURE_ERUPTIONS } from './eruptions/nature.js';
import { SPIRIT_ERUPTIONS } from './eruptions/spirit.js';
import { rotated } from './shapes.js';

const FULL_TURN = Math.PI * 2;
const { cell, baseY, burst, loop } = ERUPTION;
const DISCS = 13;
const FEATHERS = 5;

function tornadoGrowth({ frame, isLoop }) {
  if (isLoop) return 1;
  const share = frame / (burst - 1);
  return Math.sin(Math.PI * Math.min(1, share * 0.85 + 0.15)) ** 0.6;
}

function funnelColor(x, height, { grow, turn }) {
  const step = 4.4 * grow;
  const disc = Math.round(height / step);
  if (disc < 0 || disc >= DISCS) return null;
  const share = disc / DISCS;
  const wide = (5 + share ** 1.6 * 20) * grow;
  const sway = Math.sin(turn + share * 5) * 3 * share;
  const across = (x - sway) / wide;
  const bow = height - disc * step + (1 - across * across) * 2.2 * share;
  if (Math.abs(across) > 1 || Math.abs(bow) > step) return null;
  const spin = Math.sin(across * 2.6 + turn * 2 + disc * 1.3);
  if (spin > 0.45) return ART.flying.light;
  return spin > -0.35 ? ART.flying.mid : ART.flying.dark;
}

function featherColor(x, height, { grow, turn }) {
  for (let index = 0; index < FEATHERS; index += 1) {
    const angle = turn + (FULL_TURN * index) / FEATHERS;
    const reach = (10 + index * 3) * grow;
    const center = { x: Math.cos(angle) * reach, height: 10 + index * 9 };
    const [along, across] = rotated(x - center.x, height - center.height, angle * 1.4);
    const wide = 2.4 * (1 - Math.abs(along) / 5.5);
    if (Math.abs(along) > 5.5 || Math.abs(across) > wide) continue;
    return Math.abs(across) < 0.6 ? ELEMENT_ART.flying.quill : ELEMENT_ART.flying.plume;
  }
  return null;
}

function tornado(moment) {
  const count = moment.isLoop ? loop : burst;
  const spin = moment.isLoop ? 1 : 2;
  const pose = {
    grow: tornadoGrowth(moment),
    turn: (FULL_TURN * spin * moment.frame) / count,
  };
  return (px, py) => {
    const x = px - cell.width / 2;
    const height = baseY - py;
    return featherColor(x, height, pose) ?? funnelColor(x, height, pose);
  };
}

export const ERUPTION_PAINTERS = {
  fire: magmaPillar,
  flying: tornado,
  ...NATURE_ERUPTIONS,
  ...MATTER_ERUPTIONS,
  ...SPIRIT_ERUPTIONS,
};
