import Phaser from 'phaser';
import { shrinkText } from '../ui/fitText.js';
import { onClick } from '../ui/kit/click.js';
import { createMark } from '../ui/kit/mark.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROW = { height: 52, gap: 2, iconX: 20, textX: 40 };
const LINE = { normal: 1, focused: 2 };
const NOTHING = -1;

function createOffer(scene, { x, y, width, offer, onPick, onHover }) {
  const middle = y + ROW.height / 2;
  const frame = scene.add
    .rectangle(x, y, width, ROW.height)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover(true))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => onHover(false));
  onClick(frame, onPick);
  scene.add.image(x + ROW.iconX, middle, offer.textureKey);
  const wordWrap = { width: width - ROW.textX - SPACING.small };
  const name = scene.add.text(x + ROW.textX, y, offer.name, TEXT_STYLES.accent);
  const effect = scene.add.text(x + ROW.textX, y, offer.effect, { ...TEXT_STYLES.body, wordWrap });
  shrinkText(effect, { height: ROW.height - name.height });
  const top = Math.max(y, middle - (name.height + effect.height) / 2);
  name.setY(top);
  effect.setY(top + name.height);
  const mark = createMark(scene, { x, y });
  return { frame, mark };
}

export function createOfferList(scene, { x, y, width, offers, onPick }) {
  let focused = NOTHING;
  let hovered = NOTHING;
  let chosen = NOTHING;

  const rows = offers.map((offer, index) =>
    createOffer(scene, {
      x,
      y: y + index * (ROW.height + ROW.gap),
      width,
      offer,
      onPick: () => onPick(index),
      onHover(isOver) {
        hovered = isOver ? index : NOTHING;
        draw();
      },
    }),
  );

  function draw() {
    rows.forEach(({ frame, mark }, index) => {
      const isFocused = index === focused;
      const border = index === hovered ? FILLS.frame : (offers[index].color ?? FILLS.border);
      frame.setFillStyle(index === chosen ? FILLS.pressed : FILLS.cell);
      frame.setStrokeStyle(
        isFocused ? LINE.focused : LINE.normal,
        isFocused ? FILLS.selection : border,
      );
      mark.show(index === chosen ? 1 : 0);
    });
  }

  function focus(index) {
    focused = index;
    draw();
  }

  draw();
  return {
    focus,
    blur: () => focus(NOTHING),
    current: () => focused,
    isAtBottom: () => focused === rows.length - 1,
    move: (step) => focus(Phaser.Math.Clamp(focused + step, 0, rows.length - 1)),
    choose(index) {
      chosen = index;
      draw();
    },
  };
}
