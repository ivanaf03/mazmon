import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createOptionList } from './optionList.js';
import { FILLS, TEXT_STYLES } from './style.js';

const DIALOG = { width: 260, height: 110, depth: 2000, messageOffsetY: -30, optionsOffsetY: 10 };
const DIM = { color: 0x000000, alpha: 0.6 };
const OPTION_SPACING = 18;
const CANCEL_INDEX = 1;
const LINE_SPACING = 2;

export function openConfirmDialog(scene, config) {
  const { message, confirmLabel, cancelLabel, onConfirm, onCancel } = config;
  const { width, height } = scene.scale;
  const centerX = width / 2;
  const centerY = height / 2;
  const parts = [
    scene.add.rectangle(0, 0, width, height, DIM.color, DIM.alpha).setOrigin(0).setInteractive(),
    scene.add.rectangle(centerX, centerY, DIALOG.width, DIALOG.height, FILLS.panel),
    scene.add
      .text(centerX, centerY + DIALOG.messageOffsetY, message, {
        ...TEXT_STYLES.body,
        align: 'center',
        lineSpacing: LINE_SPACING,
      })
      .setOrigin(0.5),
  ].map((part) => part.setDepth(DIALOG.depth).setScrollFactor(0));

  function close(then) {
    stopBack();
    list.destroy();
    parts.forEach((part) => part.destroy());
    then();
  }

  const list = createOptionList(scene, {
    x: centerX,
    y: centerY + DIALOG.optionsOffsetY,
    spacing: OPTION_SPACING,
    depth: DIALOG.depth,
    initialFocus: CANCEL_INDEX,
    options: [
      { label: confirmLabel, onPress: () => close(onConfirm) },
      { label: cancelLabel, onPress: () => close(onCancel) },
    ],
  });
  const stopBack = listenNavigation(scene.input.keyboard, { back: () => close(onCancel) });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopBack);
}
