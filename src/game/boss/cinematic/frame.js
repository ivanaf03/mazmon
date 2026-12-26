import { addDim } from '../../ui/kit/overlay.js';
import { DEPTHS, DURATIONS, FILLS } from '../../ui/theme.js';
import { coverOf } from '../../ui/viewport.js';

export const TOP_BAR_HEIGHT = 28;
export const SPEECH_BAR_HEIGHT = 112;
const SLIDE_EASE = 'Cubic.easeOut';

export function createFrame(scene) {
  const cover = coverOf(scene);
  const bottomEdge = cover.y + cover.height;
  const dim = addDim(scene, FILLS.dim.strongAlpha);
  const addBar = (y, height) =>
    scene.add
      .rectangle(cover.x, y, cover.width, height, FILLS.bossIntro.band)
      .setOrigin(0)
      .setDepth(DEPTHS.interface);
  const top = addBar(cover.y - TOP_BAR_HEIGHT, TOP_BAR_HEIGHT);
  const bottom = addBar(bottomEdge, SPEECH_BAR_HEIGHT);
  const slide = (targets, properties, duration) =>
    scene.tweens.add({ targets, ...properties, duration, ease: SLIDE_EASE });

  return {
    open() {
      slide(dim, { alpha: { from: 0, to: 1 } }, DURATIONS.medium);
      slide(top, { y: cover.y }, DURATIONS.medium);
      slide(bottom, { y: bottomEdge - SPEECH_BAR_HEIGHT }, DURATIONS.medium);
    },
    close() {
      slide(dim, { alpha: 0 }, DURATIONS.medium);
      slide(top, { y: cover.y - TOP_BAR_HEIGHT }, DURATIONS.medium);
      slide(bottom, { y: bottomEdge }, DURATIONS.medium);
    },
  };
}
