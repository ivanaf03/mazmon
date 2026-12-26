import { DEPTHS, DURATIONS, FILLS, HUD_STRIP, SPACING, TEXT_STYLES } from './theme.js';
import { centerOfArea, playAreaOf } from './viewport.js';

const PLATE_HEIGHT = 14;
const TEXT_OFFSET_Y = -2;
const HIDDEN = 0;
const VISIBLE = 1;

export function createSubtitles(scene) {
  const { x: centerX } = centerOfArea(playAreaOf(scene));
  const middleY = HUD_STRIP.height + SPACING.hairline + PLATE_HEIGHT / 2;
  const plate = scene.add.rectangle(
    centerX,
    middleY,
    1,
    PLATE_HEIGHT,
    FILLS.plate.color,
    FILLS.plate.alpha,
  );
  const addLabel = (style) =>
    scene.add.text(0, middleY + TEXT_OFFSET_Y, '', style).setOrigin(0, 0.5);
  const speaker = addLabel(TEXT_STYLES.accent);
  const speech = addLabel(TEXT_STYLES.body);
  const container = scene.add
    .container(0, 0, [plate, speaker, speech])
    .setDepth(DEPTHS.notices)
    .setAlpha(HIDDEN);
  let timer = null;

  function fadeTo(alpha) {
    scene.tweens.killTweensOf(container);
    scene.tweens.add({ targets: container, alpha, duration: DURATIONS.fast });
  }

  function layOut() {
    const width = speaker.width + SPACING.small + speech.width;
    const left = Math.round(centerX - width / 2);
    speaker.setX(left);
    speech.setX(left + speaker.width + SPACING.small);
    plate.setSize(width + 2 * SPACING.small, PLATE_HEIGHT).setX(centerX);
  }

  return {
    show({ name, line, holdMs }) {
      timer?.remove();
      speaker.setText(`${name}:`);
      speech.setText(line);
      layOut();
      fadeTo(VISIBLE);
      timer = scene.time.delayedCall(holdMs, () => fadeTo(HIDDEN));
    },
  };
}
