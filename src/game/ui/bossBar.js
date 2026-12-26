import { fitText } from './fitText.js';
import { DEPTHS, FILLS, SIDE_PANEL_WIDTH, TEXT_STYLES } from './theme.js';
import { SCREEN } from './viewport.js';

const LAYOUT = {
  left: SIDE_PANEL_WIDTH + 6,
  right: SCREEN.width - 6,
  bottomY: SCREEN.height - 6,
  rowHeight: 12,
  barHeight: 5,
  markHeight: 9,
  markWidth: 1,
  frameWidth: 1,
  nameWidth: 74,
  nameGap: 6,
};
const LEFT_MIDDLE = [0, 0.5];
const MIDDLE = [0.5, 0.5];

function createPlate(scene, centerY) {
  const { left, right, rowHeight, nameGap } = LAYOUT;
  const { color, alpha } = FILLS.plate;
  return scene.add
    .rectangle(left - nameGap, centerY, right - left + nameGap * 2, rowHeight, color, alpha)
    .setOrigin(...LEFT_MIDDLE)
    .setDepth(DEPTHS.interface);
}

export function createBossBar(scene, { name, markRatio, row }) {
  const {
    left,
    right,
    bottomY,
    rowHeight,
    barHeight,
    markHeight,
    markWidth,
    frameWidth,
    nameWidth,
    nameGap,
  } = LAYOUT;
  const depth = DEPTHS.interface;
  const centerY = bottomY - row * rowHeight;
  const plate = createPlate(scene, centerY);
  const label = scene.add
    .text(left, centerY, '', TEXT_STYLES.chip)
    .setOrigin(...LEFT_MIDDLE)
    .setDepth(depth);
  fitText(label, name, nameWidth);
  const barLeft = left + nameWidth + nameGap;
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
    [plate, label, track, fill, mark].forEach((part) => part.destroy());
  }

  return { update, destroy };
}
