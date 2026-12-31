import Phaser from 'phaser';
import { onClick } from './kit/click.js';
import { SLOT_LOOKS, dress, wearLook } from './kit/skin.js';
import { FILLS, HUD_DEPTHS } from './theme.js';

const TAB = { width: 11, height: 30 };
const ARROW = { width: 5, height: 8 };
const FACING = { open: 180, closed: 0 };

export function createTeamStatsTab(scene, { closedX, openX, y, onPress }) {
  const box = dress(scene, SLOT_LOOKS.lit, { x: closedX, y, ...TAB })
    .setDepth(HUD_DEPTHS.stats)
    .setInteractive({ useHandCursor: true });
  const arrow = scene.add
    .triangle(0, y + TAB.height / 2, 0, 0, ARROW.width, ARROW.height / 2, 0, ARROW.height)
    .setDepth(HUD_DEPTHS.stats);

  function paint(isHovered) {
    wearLook(box, isHovered ? SLOT_LOOKS.focus : SLOT_LOOKS.lit);
    arrow.setFillStyle(isHovered ? FILLS.focus : FILLS.silk);
  }

  function setOpen(isOpen) {
    const x = isOpen ? openX : closedX;
    box.setX(x);
    arrow.setX(x + TAB.width / 2).setAngle(isOpen ? FACING.open : FACING.closed);
  }

  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => paint(true));
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => paint(false));
  onClick(box, onPress);
  paint(false);
  setOpen(false);
  return {
    setOpen,
    setVisible: (visible) => [box, arrow].forEach((part) => part.setVisible(visible)),
  };
}
