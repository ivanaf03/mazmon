import Phaser from 'phaser';
import { listenNavigation } from '../../../platform/input.js';
import { playSound } from '../../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { centerOfArea, coverOf, layoutOf } from '../viewport.js';
import { createList } from './list.js';
import { createPanel } from './panel.js';

const DIALOG = { minimumWidth: 260, padding: 14, messageGap: 18, depth: 2000 };
const OPTION_SPACING = 20;
const OPTION_WIDTH = 120;
const CANCEL_INDEX = 1;

const MESSAGE_STYLE = {
  ...TEXT_STYLES.body,
  align: 'center',
  lineSpacing: SPACING.tiny,
};

function dialogArea(label, optionCount, { centerX, centerY }) {
  const width = Math.max(DIALOG.minimumWidth, label.width + DIALOG.padding * 2);
  const height = DIALOG.padding + label.height + DIALOG.messageGap + optionCount * OPTION_SPACING;
  return { x: centerX - width / 2, y: centerY - height / 2, width, height };
}

export function openDialog(scene, config) {
  const { message, confirmLabel, cancelLabel, onConfirm, onCancel } = config;
  const { x: centerX, y: centerY } = centerOfArea(layoutOf(scene));
  const cover = coverOf(scene);
  const dim = scene.add
    .rectangle(cover.x, cover.y, cover.width, cover.height, FILLS.dim.color, FILLS.dim.alpha)
    .setOrigin(0)
    .setInteractive();
  const label = scene.add.text(centerX, 0, message, MESSAGE_STYLE).setOrigin(0.5, 0);
  const optionCount = cancelLabel ? 2 : 1;
  const area = dialogArea(label, optionCount, { centerX, centerY });
  const panel = createPanel(scene, area);
  label.setY(area.y + DIALOG.padding);
  const parts = [dim, panel, label];
  parts.forEach((part) => part.setDepth(DIALOG.depth));
  scene.children.bringToTop(label);

  function close(then) {
    stopBack();
    list.destroy();
    parts.forEach((part) => part.destroy());
    then();
  }

  const list = createList(scene, {
    x: centerX,
    y: label.y + label.height + DIALOG.messageGap,
    spacing: OPTION_SPACING,
    width: OPTION_WIDTH,
    depth: DIALOG.depth,
    initialFocus: cancelLabel ? CANCEL_INDEX : 0,
    options: [
      { label: confirmLabel, onPress: () => close(onConfirm) },
      ...(cancelLabel ? [{ label: cancelLabel, onPress: () => close(onCancel) }] : []),
    ],
  });
  const onBack = config.onBack ?? (cancelLabel ? onCancel : onConfirm);
  const stopBack = listenNavigation(scene.input.keyboard, {
    back() {
      playSound(scene, SOUND_EVENTS.back);
      close(onBack);
    },
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopBack);
}
