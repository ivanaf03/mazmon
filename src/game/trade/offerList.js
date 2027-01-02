import Phaser from 'phaser';
import { playMove } from '../audio/interfaceSound.js';
import { fitText } from '../ui/fitText.js';
import { createCell } from '../ui/kit/cell.js';
import { onClick } from '../ui/kit/click.js';
import { createMark } from '../ui/kit/mark.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROW = { height: 34, gap: 2, iconX: 18, textX: 36 };
const NOTHING = -1;

function createOffer(scene, { x, y, width, offer, onPick, onHover }) {
  const middle = y + ROW.height / 2;
  const frame = createCell(scene, { x, y, width, height: ROW.height });
  frame.box
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover(true))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => onHover(false));
  onClick(frame.box, onPick);
  scene.add.image(x + ROW.iconX, middle, offer.textureKey);
  const textWidth = width - ROW.textX - SPACING.small;
  const name = scene.add.text(x + ROW.textX, y, '', TEXT_STYLES.accent);
  const summary = scene.add.text(x + ROW.textX, y, '', TEXT_STYLES.muted);
  fitText(name, offer.name, textWidth);
  fitText(summary, offer.summary, textWidth);
  const top = Math.max(y, middle - (name.height + summary.height) / 2);
  name.setY(top);
  summary.setY(top + name.height);
  const mark = createMark(scene, { x, y });
  return { frame, mark };
}

export function createOfferList(scene, { x, y, width, offers, onPick, onPreview }) {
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
        if (isOver) onPreview(index);
      },
    }),
  );

  function draw() {
    rows.forEach(({ frame, mark }, index) => {
      frame.show({
        focused: index === focused,
        hovered: index === hovered || index === chosen,
        color: offers[index].color,
      });
      mark.show(index === chosen ? 1 : 0);
    });
  }

  function focus(index) {
    if (index !== NOTHING && index !== focused) playMove(scene);
    focused = index;
    draw();
    if (index !== NOTHING) onPreview(index);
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
