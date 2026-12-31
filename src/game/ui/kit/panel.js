import { dress, wearLook } from './skin.js';

const OUTSET = 1;
const LOOKS = { dark: 'panel', raised: 'panel-raised' };

function outsetArea({ x, y, width, height }) {
  return {
    x: x - OUTSET,
    y: y - OUTSET,
    width: width + OUTSET * 2,
    height: height + OUTSET * 2,
  };
}

export function createPanel(scene, area, { isRaised = false, depth = 0 } = {}) {
  const frame = isRaised ? LOOKS.raised : LOOKS.dark;
  return dress(scene, frame, outsetArea(area)).setDepth(depth);
}

export function placePanel(panel, area) {
  const { x, y, width, height } = outsetArea(area);
  return panel.setPosition(x, y).setSize(width, height);
}

export function raisePanel(panel, isRaised) {
  return wearLook(panel, isRaised ? LOOKS.raised : LOOKS.dark);
}
