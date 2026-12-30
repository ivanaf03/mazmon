import { DEPTHS, FILLS } from '../theme.js';

export const STICK_RADIUS = 36;

const KNOB_RADIUS = 15;
const LINE_WIDTH = 2;
const ALPHA = { base: 0.3, line: 0.6, knob: 0.55 };

export function createStickView(scene, { sticks, stick }) {
  const base = scene.add
    .circle(0, 0, STICK_RADIUS, FILLS.background, ALPHA.base)
    .setStrokeStyle(LINE_WIDTH, FILLS.silk, ALPHA.line);
  const knob = scene.add.circle(0, 0, KNOB_RADIUS, FILLS.silk, ALPHA.knob);
  const parts = [base, knob].map((part) => part.setDepth(DEPTHS.touch));
  const rest = { x: 0, y: 0 };

  return {
    parts,
    placeAt(x, y) {
      rest.x = x;
      rest.y = y;
    },
    update() {
      const hold = sticks.holdOf(stick);
      const center = hold ? scene.cameras.main.getWorldPoint(hold.x, hold.y) : rest;
      const { x, y, strength } = sticks.read(stick);
      const reach = strength * STICK_RADIUS;
      base.setPosition(center.x, center.y);
      knob.setPosition(center.x + x * reach, center.y + y * reach);
    },
  };
}
