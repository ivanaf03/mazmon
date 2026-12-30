import Phaser from 'phaser';
import { shrinkText } from '../fitText.js';
import { DEPTHS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';

const LINE_WIDTH = 1;
const ALPHA = { rest: 0.7, pressed: 1 };

export function createTouchButton(scene, { width, height, radius, label, onPress }) {
  const box = scene.add
    .rectangle(0, 0, width, height, FILLS.panel, ALPHA.rest)
    .setRounded(radius)
    .setStrokeStyle(LINE_WIDTH, FILLS.frame)
    .setInteractive();
  const caption = scene.add.text(0, 0, label, TEXT_STYLES.body).setOrigin(0.5);
  shrinkText(caption, { width: width - SPACING.small });
  const parts = [box, caption].map((part) => part.setDepth(DEPTHS.touch));

  const release = () => box.setFillStyle(FILLS.panel, ALPHA.rest);
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    box.setFillStyle(FILLS.pressed, ALPHA.pressed);
    onPress();
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, release);
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);

  return {
    placeAt(x, y) {
      box.setPosition(x, y);
      caption.setPosition(x, y - SPACING.hairline);
    },
    setLabel: (nextLabel) => caption.setText(nextLabel),
    setBorder: (color, lineWidth) => box.setStrokeStyle(lineWidth, color),
    setVisible: (visible) => parts.forEach((part) => part.setVisible(visible)),
  };
}
