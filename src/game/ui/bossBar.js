import { FILLS, SIDE_PANEL_WIDTH, TEXT_STYLES } from './theme.js';
import { SCREEN } from './viewport.js';

const LAYOUT = {
  left: SIDE_PANEL_WIDTH + 6,
  right: SCREEN.width - 6,
  centerY: SCREEN.height - 6,
  barHeight: 5,
  markHeight: 9,
  markWidth: 1,
  frameWidth: 1,
  nameGap: 6,
  depth: 1200,
};
const LEFT_MIDDLE = [0, 0.5];
const MIDDLE = [0.5, 0.5];

export function createBossBar(scene, { name, markRatio }) {
  const { left, right, centerY, barHeight, markHeight, markWidth, frameWidth, nameGap, depth } =
    LAYOUT;
  const label = scene.add
    .text(left, centerY, name, TEXT_STYLES.chip)
    .setOrigin(...LEFT_MIDDLE)
    .setDepth(depth);
  const barLeft = left + label.width + nameGap;
  const width = right - barLeft;
  const track = scene.add
    .rectangle(barLeft, centerY, width, barHeight, FILLS.bossBar.track)
    .setOrigin(...LEFT_MIDDLE)
    .setStrokeStyle(frameWidth, FILLS.bossBar.frame)
    .setDepth(depth);
  const fill = scene.add
    .rectangle(barLeft, centerY, width, barHeight, FILLS.bossBar.phases.first)
    .setOrigin(...LEFT_MIDDLE)
    .setDepth(depth);
  const mark = scene.add
    .rectangle(
      barLeft + width * (markRatio ?? 0),
      centerY,
      markWidth,
      markHeight,
      FILLS.bossBar.mark,
    )
    .setOrigin(...MIDDLE)
    .setDepth(depth)
    .setVisible(markRatio !== null);

  function update({ health, phase, shielded, typeColor }) {
    const ratio = health.max > 0 ? health.current / health.max : 0;
    const color = typeColor ?? FILLS.bossBar.phases[phase];
    fill.setScale(ratio, 1).setVisible(ratio > 0);
    fill.setFillStyle(shielded ? FILLS.bossBar.shielded : color);
  }

  function destroy() {
    [label, track, fill, mark].forEach((part) => part.destroy());
  }

  return { update, destroy };
}
