import Phaser from 'phaser';
import { onClick } from '../ui/kit/click.js';
import { makeDraggable } from '../ui/kit/drag.js';
import { FILLS } from '../ui/theme.js';

export const HELD_SLOT_SIZE = 26;

const EMPTY_TEXTURE = '__DEFAULT';
const LINE_WIDTH = 1;
const ICON_SCALE = 0.8;
const DIMMED = 0.45;
const REMOVE_MARK = { size: 7, inset: 5, lineWidth: 2 };

function createRemoveMark(scene, { x, y }) {
  const left = x + HELD_SLOT_SIZE - REMOVE_MARK.size - REMOVE_MARK.inset / 2;
  const top = y + REMOVE_MARK.inset / 2;
  const right = left + REMOVE_MARK.size;
  const bottom = top + REMOVE_MARK.size;
  return scene.add
    .graphics()
    .fillStyle(FILLS.background)
    .fillRect(left - 1, top - 1, REMOVE_MARK.size + 2, REMOVE_MARK.size + 2)
    .lineStyle(REMOVE_MARK.lineWidth, FILLS.danger)
    .lineBetween(left, top, right, bottom)
    .lineBetween(left, bottom, right, top)
    .setVisible(false);
}

export function createHeldSlot(scene, { x, y, dropTargets, onHover, onRemove, onMove }) {
  const box = scene.add
    .rectangle(x, y, HELD_SLOT_SIZE, HELD_SLOT_SIZE, FILLS.field)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true });
  const icon = scene.add
    .image(x + HELD_SLOT_SIZE / 2, y + HELD_SLOT_SIZE / 2, EMPTY_TEXTURE)
    .setScale(ICON_SCALE);
  const mark = createRemoveMark(scene, { x, y });
  let entry = null;
  let canRemove = false;

  const isFull = () => Boolean(entry?.itemId);
  const isRemovable = () => canRemove && isFull();

  function paint(isHovered) {
    box.setStrokeStyle(LINE_WIDTH, isHovered ? FILLS.silk : (entry?.color ?? FILLS.border));
    mark.setVisible(isHovered && isRemovable());
  }

  const drag = makeDraggable(scene, box, {
    canDrag: isRemovable,
    ghost: () => ({ textureKey: entry.textureKey }),
    targetAt: dropTargets.at,
    onStart: () => icon.setAlpha(DIMMED),
    onAim: dropTargets.aim,
    onEnd: () => icon.setAlpha(1),
    onDrop: (target) => (target === null ? onRemove(entry) : onMove(entry, target)),
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
    paint(true);
    if (isFull()) onHover(entry);
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    paint(false);
    onHover(null);
  });
  onClick(box, () => {
    if (isRemovable() && !drag.hasMoved()) onRemove(entry);
  });

  return {
    show(nextEntry, isEditable) {
      entry = nextEntry ?? null;
      canRemove = isEditable;
      const isShown = entry !== null;
      box.setVisible(isShown);
      icon.setVisible(isFull());
      if (isFull()) icon.setTexture(entry.textureKey);
      paint(false);
    },
  };
}
