import Phaser from 'phaser';
import { fitText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { onClick } from '../ui/kit/click.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { HELD_SLOT_SIZE, createHeldSlot } from './heldSlot.js';

const ROW = { height: 32, gap: 2, portraitSize: 28, textX: 36, nameY: 1, statusY: 15 };
const ICON = { spacing: 14, insetX: 10, insetY: 8, scale: 0.6, count: 2 };
const HELD = { count: 2, gap: 3, inset: 3 };
const HELD_WIDTH = HELD.count * (HELD_SLOT_SIZE + HELD.gap) + HELD.inset;
const KEY = { x: 3, y: 17, width: 26 };
const LINE = { normal: 1, focused: 2 };
const BLOCKED_ALPHA = 0.55;
const NOBODY = null;

function createIcons(scene, { x, y, width }) {
  const images = Array.from({ length: ICON.count }, (_, index) =>
    scene.add
      .image(x + width - ICON.insetX - index * ICON.spacing, y + ICON.insetY, '__DEFAULT')
      .setScale(ICON.scale),
  );
  return (textureKeys) =>
    images.forEach((image, index) => {
      image.setVisible(index < textureKeys.length);
      if (index < textureKeys.length) image.setTexture(textureKeys[index]);
    });
}

function createHeldSlots(scene, { x, y, width, dropTargets, onHeldHover, onRemove, onMove }) {
  const left = x + width - HELD_WIDTH;
  return Array.from({ length: HELD.count }, (_, index) =>
    createHeldSlot(scene, {
      x: left + index * (HELD_SLOT_SIZE + HELD.gap),
      y: y + HELD.inset,
      dropTargets,
      onHover: onHeldHover,
      onRemove,
      onMove,
    }),
  );
}

function createRow(scene, config) {
  const { x, y, width, portraits, levelText, keyText, onFocus, onPick } = config;
  const frame = scene.add.rectangle(x, y, width, ROW.height, FILLS.cell).setOrigin(0);
  const portrait = scene.add.image(x + SPACING.tiny, y + SPACING.tiny, '__DEFAULT').setOrigin(0);
  portrait.setVisible(false);
  const key = scene.add.text(x + KEY.x, y + KEY.y, '', TEXT_STYLES.chip);
  fitText(key, keyText, KEY.width);
  const name = scene.add.text(x + ROW.textX, y + ROW.nameY, '', TEXT_STYLES.body);
  const status = scene.add.text(x + ROW.textX, y + ROW.statusY, '', TEXT_STYLES.body);
  const showIcons = createIcons(scene, { x, y, width });
  frame
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onFocus);
  onClick(frame, onPick);
  const heldSlots = createHeldSlots(scene, config);

  return {
    frame,
    show({ member, pokemon, isReady, canRemove, icons, held, status: reason }) {
      const level = fillTemplate(levelText, { level: member.level });
      const textWidth = width - ROW.textX - (held.length > 0 ? HELD_WIDTH : SPACING.tiny);
      fitText(name, `${pokemon.name} - ${level}`, textWidth);
      name.setAlpha(isReady ? 1 : BLOCKED_ALPHA);
      fitText(status, reason, textWidth);
      showIcons(icons);
      heldSlots.forEach((slot, index) => slot.show(held[index], canRemove));
      status.setColor(isReady ? COLORS.highlight : COLORS.muted);
      frame.setFillStyle(isReady ? FILLS.raised : FILLS.field);
      portrait.setAlpha(isReady ? 1 : BLOCKED_ALPHA);
      portraits.request(pokemon, (textureKey) => {
        if (!portrait.active) return;
        portrait
          .setTexture(textureKey)
          .setDisplaySize(ROW.portraitSize, ROW.portraitSize)
          .setVisible(true);
      });
    },
  };
}

export function createTeamRows(scene, config) {
  const { x, y, width, keyTexts, slot, onPick, onRemove, onMove } = config;
  let entries = [];
  let focused = NOBODY;
  let aimed = NOBODY;

  function rowAt(point) {
    const index = Math.floor((point.y - y) / (ROW.height + ROW.gap));
    const isInside = point.x >= x && point.x <= x + width;
    return isInside && entries[index] ? index : NOBODY;
  }

  function aim(index, isAllowed) {
    aimed = index === NOBODY ? NOBODY : { index, isAllowed };
    paint();
  }

  const rows = keyTexts.map((keyText, index) =>
    createRow(scene, {
      ...config,
      keyText,
      y: y + index * (ROW.height + ROW.gap),
      dropTargets: { at: rowAt, aim: (target) => aim(target, true) },
      onFocus: () => focus(index),
      onPick: () => pick(index),
      onRemove: (held) => onRemove({ ...held, index }),
      onMove(held, to) {
        if (to !== index) onMove({ ...held, from: index, to });
      },
    }),
  );

  function heldOf(index) {
    const { held, canRemove } = entries[index];
    return canRemove
      ? held.find((entry) => entry.slot === slot && entry.itemId !== null)
      : undefined;
  }

  const isFocusable = (index) =>
    Boolean(entries[index]) && (entries[index].isReady || Boolean(heldOf(index)));

  function lineOf(index) {
    if (aimed?.index === index)
      return { width: LINE.focused, color: aimed.isAllowed ? FILLS.selection : FILLS.danger };
    if (index === focused) return { width: LINE.focused, color: FILLS.selection };
    return { width: LINE.normal, color: FILLS.border };
  }

  function paint() {
    rows.forEach(({ frame }, index) => {
      const line = lineOf(index);
      frame.setStrokeStyle(line.width, line.color);
    });
  }

  function focus(index) {
    if (index !== NOBODY && !isFocusable(index)) return;
    focused = index;
    paint();
  }

  function pick(index) {
    if (entries[index]?.isReady) onPick(index);
  }

  function focusFirst() {
    const ready = entries.findIndex((entry) => entry.isReady);
    const first = ready >= 0 ? ready : entries.findIndex((entry, index) => isFocusable(index));
    if (first >= 0) focus(first);
  }

  return {
    show(nextEntries) {
      entries = nextEntries;
      entries.forEach((entry, index) => rows[index].show(entry));
      focus(NOBODY);
    },
    dropTargets: {
      at: rowAt,
      aim: (index) => aim(index, index !== NOBODY && entries[index].isReady),
    },
    pick,
    focusFirst,
    hasFocus: () => focused !== NOBODY,
    blur: () => focus(NOBODY),
    confirm: () => pick(focused),
    removeFocused() {
      const held = focused === NOBODY ? undefined : heldOf(focused);
      if (held) onRemove({ ...held, index: focused });
    },
    move(step) {
      const reachable = entries.map((entry, index) => index).filter(isFocusable);
      if (reachable.length === 0) return;
      const position = Phaser.Math.Wrap(reachable.indexOf(focused) + step, 0, reachable.length);
      focus(reachable[position]);
    },
  };
}
