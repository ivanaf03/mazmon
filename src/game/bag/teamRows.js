import Phaser from 'phaser';
import { fitText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { onClick } from '../ui/kit/click.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROW = { height: 32, gap: 2, portraitSize: 28, textX: 36, nameY: 1, statusY: 15 };
const ICON = { spacing: 14, insetX: 10, insetY: 8, scale: 0.6, count: 2 };
const LINE = { normal: 1, focused: 2 };
const BLOCKED_ALPHA = 0.55;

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

function createRow(scene, { x, y, width, portraits, levelText, onFocus, onPick }) {
  const frame = scene.add.rectangle(x, y, width, ROW.height, FILLS.cell).setOrigin(0);
  const portrait = scene.add.image(x + SPACING.tiny, y + SPACING.tiny, '__DEFAULT').setOrigin(0);
  portrait.setVisible(false);
  const name = scene.add.text(x + ROW.textX, y + ROW.nameY, '', TEXT_STYLES.body);
  const status = scene.add.text(x + ROW.textX, y + ROW.statusY, '', TEXT_STYLES.body);
  const showIcons = createIcons(scene, { x, y, width });
  const statusWidth = width - ROW.textX - SPACING.tiny;
  frame
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onFocus);
  onClick(frame, onPick);

  return {
    frame,
    show({ member, pokemon, isReady, icons, status: reason }) {
      const level = fillTemplate(levelText, { level: member.level });
      name.setText(`${pokemon.name} - ${level}`).setAlpha(isReady ? 1 : BLOCKED_ALPHA);
      fitText(status, reason, statusWidth);
      showIcons(icons);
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
  const { x, y, width, count, portraits, levelText, onPick } = config;
  let entries = [];
  let focused = null;
  const rows = Array.from({ length: count }, (_, index) =>
    createRow(scene, {
      x,
      y: y + index * (ROW.height + ROW.gap),
      width,
      portraits,
      levelText,
      onFocus: () => focus(index),
      onPick: () => pick(index),
    }),
  );

  function paint() {
    rows.forEach(({ frame }, index) => {
      const isFocused = index === focused;
      frame.setStrokeStyle(
        isFocused ? LINE.focused : LINE.normal,
        isFocused ? FILLS.selection : FILLS.border,
      );
    });
  }

  function focus(index) {
    if (index !== null && !entries[index]?.isReady) return;
    focused = index;
    paint();
  }

  function pick(index) {
    if (entries[index]?.isReady) onPick(index);
  }

  return {
    show(nextEntries) {
      entries = nextEntries;
      entries.forEach((entry, index) => rows[index].show(entry));
      focus(null);
    },
    hasFocus: () => focused !== null,
    blur: () => focus(null),
    confirm: () => pick(focused),
    focusFirst: () => focus(entries.findIndex((entry) => entry.isReady)),
    move(step) {
      const ready = entries.flatMap((entry, index) => (entry.isReady ? [index] : []));
      if (ready.length === 0) return;
      const position = Phaser.Math.Wrap(ready.indexOf(focused) + step, 0, ready.length);
      focus(ready[position]);
    },
  };
}
