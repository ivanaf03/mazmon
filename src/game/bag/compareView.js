import Phaser from 'phaser';
import { stoneKeyFor } from '../assets/stones.js';
import { shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { createButton } from '../ui/kit/button.js';
import { drawPanel } from '../ui/kit/panel.js';
import { addDim } from '../ui/kit/overlay.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';
import { VIEW } from '../ui/viewport.js';

const PANEL = { width: 320, height: 216 };
const TOP = -PANEL.height / 2;
const COLUMN_X = 100;
const ROWS = {
  title: TOP + 6,
  portrait: TOP + 50,
  name: TOP + 74,
  chips: TOP + 92,
  stats: TOP + 121,
  arrows: TOP + 50,
  buttons: TOP + 184,
  help: TOP + 198,
};
const STAT_SPACING = 14;
const PORTRAIT_SIZE = 40;
const CHIP = { width: 60, height: 13, gap: 1 };
const BUTTON = { width: 100, offsetX: 60 };
const STATS = ['health', 'attack', 'defense', 'speed'];
const TARGET_ARROW_OFFSET = 34;

function createSide(scene, x, { typeChart, portraits }) {
  const container = scene.add.container(x, 0);
  const portrait = scene.add.image(0, ROWS.portrait, '__DEFAULT').setVisible(false);
  const name = scene.add.text(0, ROWS.name, '', TEXT_STYLES.accent).setOrigin(0.5, 0);
  const stats = STATS.map((_, index) =>
    scene.add.text(0, ROWS.stats + index * STAT_SPACING, '', TEXT_STYLES.body).setOrigin(0.5, 0),
  );
  const chips = scene.add.container(0, ROWS.chips);
  container.add([portrait, name, chips, ...stats]);

  function drawChips(types) {
    chips.removeAll(true);
    types.forEach((type, index) => {
      const y = index * (CHIP.height + CHIP.gap);
      const fill = typeFillOf(typeChart, type);
      const label = scene.add.text(0, y + CHIP.height / 2, typeChart[type].name, TEXT_STYLES.chip);
      chips.add([
        scene.add.rectangle(0, y, CHIP.width, CHIP.height, fill).setOrigin(0.5, 0),
        shrinkText(label.setOrigin(0.5), { width: CHIP.width }),
      ]);
    });
  }

  return {
    container,
    show(pokemon, lines) {
      name.setText(pokemon.name);
      drawChips(pokemon.types);
      lines.forEach(({ label, color }, index) => stats[index].setText(label).setColor(color));
      portraits.request(pokemon, (textureKey) => {
        if (!portrait.active || name.text !== pokemon.name) return;
        portrait
          .setTexture(textureKey)
          .setDisplaySize(PORTRAIT_SIZE, PORTRAIT_SIZE)
          .setVisible(true);
      });
    },
  };
}

function colorOfChange(change) {
  if (change > 0) return COLORS.success;
  return change < 0 ? COLORS.danger : COLORS.text;
}

function statLines(stats, before, text) {
  return STATS.map((stat) => ({
    label: fillTemplate(text.recruit.stat, { name: text.wiki.stats[stat], value: stats[stat] }),
    color: colorOfChange(stats[stat] - before[stat]),
  }));
}

function createButtons(scene, { text, onConfirm, onCancel }) {
  const button = (x, label, onPress) =>
    createButton(scene, { x, y: ROWS.buttons, width: BUTTON.width, label, onPress });
  const confirm = button(-BUTTON.offsetX, text.bag.confirm, onConfirm);
  confirm.setFocused(true);
  return { confirm, all: [confirm, button(BUTTON.offsetX, text.bag.cancel, onCancel)] };
}

export function openCompareView(scene, config) {
  const { row, targets, stoneType, statsOf, text, onCancel } = config;
  const current = statsOf(row.member, row.pokemon);
  let targetIndex = 0;
  const buttons = createButtons(scene, {
    text,
    onConfirm: () => config.onConfirm(targets[targetIndex]),
    onCancel,
  });
  const before = createSide(scene, -COLUMN_X, config);
  const after = createSide(scene, COLUMN_X, config);
  const centered = (y, label, style) => scene.add.text(0, y, label, style).setOrigin(0.5, 0);
  const area = { x: -PANEL.width / 2, y: TOP, width: PANEL.width, height: PANEL.height };
  const dim = addDim(scene).setInteractive();
  const arrows = [
    { x: COLUMN_X - TARGET_ARROW_OFFSET, label: '<', step: -1 },
    { x: COLUMN_X + TARGET_ARROW_OFFSET, label: '>', step: 1 },
  ].map(({ x, label, step }) =>
    createButton(scene, { x, y: ROWS.arrows, label, onPress: () => move(step) }),
  );
  const container = scene.add.container(VIEW.width / 2, VIEW.height / 2, [
    drawPanel(scene.add.graphics(), area),
    centered(ROWS.title, fillTemplate(text.bag.question, { name: row.pokemon.name }), {
      ...TEXT_STYLES.accent,
    }),
    scene.add.image(0, ROWS.portrait, stoneKeyFor(stoneType)),
    scene.add
      .triangle(
        0,
        ROWS.stats + STAT_SPACING * 1.5,
        0,
        0,
        SPACING.medium,
        SPACING.small,
        0,
        SPACING.medium,
      )
      .setFillStyle(FILLS.accent),
    before.container,
    after.container,
    ...buttons.all.flatMap((button) => button.parts),
    ...arrows.flatMap((button) => button.parts),
    centered(ROWS.help, targets.length > 1 ? text.bag.chooseHelp : text.bag.confirmHelp, {
      ...TEXT_STYLES.muted,
    }),
  ]);
  arrows.forEach((arrow) => arrow.setVisible(targets.length > 1));

  function showTarget() {
    const target = targets[targetIndex];
    after.show(target, statLines(statsOf(row.member, target), current, text));
  }

  function move(step) {
    if (targets.length < 2) return;
    targetIndex = Phaser.Math.Wrap(targetIndex + step, 0, targets.length);
    showTarget();
  }

  before.show(row.pokemon, statLines(current, current, text));
  showTarget();
  return {
    move,
    confirm: () => buttons.confirm.press(),
    destroy() {
      dim.destroy();
      container.destroy();
    },
  };
}
