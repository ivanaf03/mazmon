import { around, chain, rotate, scale, translate } from './affine.js';

const STRIDE_ANGLE = 0.6;
const ARM_SWING = 0.5;
const TAIL_SWING = 0.25;
const FLAP_ANGLE = 0.6;
const HOVER_WAVE = 1;
const HEAD_SCALE = 1.16;
const PAIRED_GROUPS = new Set(['arm', 'leg', 'hind', 'wing']);

const GROUP_TURNS = {
  body: () => [0, 0, 0],
  head: ({ head }) => [head, 0, 0],
  arm: ({ arms, stride }, side) => [arms - side * stride * ARM_SWING, 0, 0],
  leg: ({ stride }, side) => [side * stride * STRIDE_ANGLE, 0, 0],
  hind: ({ stride }, side) => [-side * stride * STRIDE_ANGLE, 0, 0],
  tail: ({ stride, flap }) => [0, (stride + flap) * TAIL_SWING, 0],
  wing: ({ flap }, side) => [0, 0, side * flap * FLAP_ANGLE],
};

function pivotOf(parts, part) {
  const isPaired = PAIRED_GROUPS.has(part.group);
  return parts.find(({ group, side }) => group === part.group && (!isPaired || side === part.side))
    .center;
}

export function poseRoot(motion, hover) {
  const wave = hover > 0 ? motion.flap * HOVER_WAVE : 0;
  const move = [motion.side, motion.lift + hover + wave, motion.forward];
  return chain(translate(move), rotate([motion.lean, 0, 0]), scale([1, motion.squash, 1]));
}

export function posePart(parts, part, motion) {
  const turn = GROUP_TURNS[part.group](motion, part.side);
  const size = part.group === 'head' ? HEAD_SCALE : 1;
  return around(pivotOf(parts, part), chain(rotate(turn), scale([size, size, size])));
}
