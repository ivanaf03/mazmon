import Phaser from 'phaser';
import { listenNavigation } from '../../../platform/input.js';
import { FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { centerOfArea, coverOf, layoutOf } from '../viewport.js';
import { createList } from './list.js';
import { createPanel } from './panel.js';

const DIALOG = { width: 260, height: 110, depth: 2000, messageOffsetY: -24, optionsOffsetY: 14 };
const OPTION_SPACING = 20;
const OPTION_WIDTH = 120;
const CANCEL_INDEX = 1;

export function openDialog(scene, config) {
  const { message, confirmLabel, cancelLabel, onConfirm, onCancel } = config;
  const { x: centerX, y: centerY } = centerOfArea(layoutOf(scene));
  const cover = coverOf(scene);
  const area = {
    x: centerX - DIALOG.width / 2,
    y: centerY - DIALOG.height / 2,
    width: DIALOG.width,
    height: DIALOG.height,
  };
  const parts = [
    scene.add
      .rectangle(cover.x, cover.y, cover.width, cover.height, FILLS.dim.color, FILLS.dim.alpha)
      .setOrigin(0)
      .setInteractive(),
    createPanel(scene, area),
    scene.add
      .text(centerX, centerY + DIALOG.messageOffsetY, message, {
        ...TEXT_STYLES.body,
        align: 'center',
        lineSpacing: SPACING.tiny,
      })
      .setOrigin(0.5),
  ].map((part) => part.setDepth(DIALOG.depth));

  function close(then) {
    stopBack();
    list.destroy();
    parts.forEach((part) => part.destroy());
    then();
  }

  const list = createList(scene, {
    x: centerX,
    y: centerY + DIALOG.optionsOffsetY,
    spacing: OPTION_SPACING,
    width: OPTION_WIDTH,
    depth: DIALOG.depth,
    initialFocus: cancelLabel ? CANCEL_INDEX : 0,
    options: [
      { label: confirmLabel, onPress: () => close(onConfirm) },
      ...(cancelLabel ? [{ label: cancelLabel, onPress: () => close(onCancel) }] : []),
    ],
  });
  const onBack = cancelLabel ? onCancel : onConfirm;
  const stopBack = listenNavigation(scene.input.keyboard, { back: () => close(onBack) });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopBack);
}
