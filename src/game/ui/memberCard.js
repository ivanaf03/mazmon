import Phaser from 'phaser';
import { fitText } from './fitText.js';
import { fillTemplate } from './format.js';
import { describeEffects } from './itemText.js';
import { createPanel, placePanel } from './kit/panel.js';
import { COLORS, DURATIONS, FILLS, HUD_DEPTHS, SPACING, TEXT_STYLES } from './theme.js';
import { createTypeChip, typeFillOf } from './typeChip.js';
import { SCREEN } from './viewport.js';

const CARD = { width: 196, padding: 6, rowHeight: 15 };
const CHIP = { width: 72, height: 13, gap: 3 };
const BAR = { width: 54, height: 4 };
const ROWS = { name: 4, chips: 21, stats: 38, moves: 102 };
const STONE_HEIGHT = 32;
const SWATCH = { size: 7, gap: 4 };
const NAME_WIDTH = 140;
const FULL_RATING = 100;
const MAX_TYPES = 2;
const STAT_IDS = ['attack', 'health', 'defense', 'speed'];
const MIDDLE_LEFT = [0, 0.5];

function createStatRow(scene, { y, label }) {
  const middle = y + CARD.rowHeight / 2;
  const right = CARD.width - CARD.padding;
  const name = scene.add
    .text(CARD.padding, middle, label, TEXT_STYLES.muted)
    .setOrigin(...MIDDLE_LEFT);
  const value = scene.add
    .text(right - BAR.width - SPACING.medium, middle, '', TEXT_STYLES.body)
    .setOrigin(1, 0.5);
  const bar = (fill) =>
    scene.add
      .rectangle(right - BAR.width, middle, BAR.width, BAR.height, fill)
      .setOrigin(...MIDDLE_LEFT);
  const track = bar(FILLS.barTrack);
  const fill = bar(FILLS.accent);
  return {
    parts: [name, value, track, fill],
    show(text, rating) {
      value.setText(text);
      fill.setScale(Math.min(1, rating / FULL_RATING), 1);
    },
  };
}

function createMoveRow(scene, y) {
  const middle = y + CARD.rowHeight / 2;
  const swatch = scene.add
    .rectangle(CARD.padding, middle, SWATCH.size, SWATCH.size, FILLS.unknownType)
    .setOrigin(...MIDDLE_LEFT);
  const name = scene.add
    .text(CARD.padding + SWATCH.size + SWATCH.gap, middle, '', TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  return { parts: [swatch, name], swatch, name };
}

function setAllVisible(parts, visible) {
  parts.forEach((part) => part.setVisible(visible));
}

export function createMemberCard(scene, { x, pokedex, text }) {
  const { typeChart } = pokedex;
  const panel = createPanel(scene, { x: 0, y: 0, width: CARD.width, height: STONE_HEIGHT });
  const name = scene.add.text(CARD.padding, ROWS.name, '', TEXT_STYLES.accent);
  const level = scene.add
    .text(CARD.width - CARD.padding, ROWS.name, '', TEXT_STYLES.body)
    .setOrigin(1, 0);
  const stone = scene.add.text(CARD.padding, 0, '', {
    ...TEXT_STYLES.success,
    wordWrap: { width: CARD.width - CARD.padding * 2 },
  });
  const held = scene.add.text(CARD.padding, 0, '', {
    ...TEXT_STYLES.body,
    wordWrap: { width: CARD.width - CARD.padding * 2 },
  });
  const chips = Array.from({ length: MAX_TYPES }, (unused, index) =>
    createTypeChip(scene, {
      x: CARD.padding + index * (CHIP.width + CHIP.gap),
      y: ROWS.chips,
      width: CHIP.width,
      height: CHIP.height,
    }),
  );
  const statRows = STAT_IDS.map((stat, index) =>
    createStatRow(scene, {
      y: ROWS.stats + index * CARD.rowHeight,
      label: text.wiki.stats[stat],
    }),
  );
  const moveRows = Array.from({ length: MAX_TYPES }, (unused, index) =>
    createMoveRow(scene, ROWS.moves + index * CARD.rowHeight),
  );
  const container = scene.add
    .container(x, 0, [
      panel,
      name,
      level,
      ...chips.flatMap(({ box, text: label }) => [box, label]),
      ...statRows.flatMap(({ parts }) => parts),
      ...moveRows.flatMap(({ parts }) => parts),
      held,
      stone,
    ])
    .setDepth(HUD_DEPTHS.card)
    .setVisible(false);
  let pending = null;
  let subject = null;

  function drawTypes({ types }) {
    chips.forEach((chip, index) => {
      const type = types[index];
      setAllVisible([chip.box, chip.text], Boolean(type));
      setAllVisible(moveRows[index].parts, Boolean(type));
      if (!type) return;
      chip.show(typeChart, type);
      moveRows[index].swatch.setFillStyle(typeFillOf(typeChart, type));
      moveRows[index].name.setText(pokedex.attackForType(type).name);
    });
  }

  function drawStats(member) {
    const values = { ...member.stats, health: fillTemplate(text.run.slotHealth, member) };
    STAT_IDS.forEach((stat, index) => statRows[index].show(values[stat], member.ratings[stat]));
  }

  function describeHeld(id) {
    const item = pokedex.getItem(id);
    const title = fillTemplate(text.run.holds, { name: item.name });
    return `${title}\n${describeEffects(item, { text, typeChart })}`;
  }

  function drawHeld({ heldIds }, y) {
    held.setY(y).setVisible(heldIds.length > 0);
    if (heldIds.length === 0) return y;
    held.setText(heldIds.map(describeHeld).join('\n'));
    return y + held.height;
  }

  function drawStone({ stoneType }, y) {
    stone.setY(y).setVisible(stoneType !== null);
    if (stoneType === null) return;
    const { name: stoneName } = pokedex.stoneForType(stoneType);
    stone.setText(fillTemplate(text.run.canEvolve, { stone: stoneName }));
  }

  function draw() {
    const member = subject.member();
    if (!member) {
      close();
      return;
    }
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const movesBottom = ROWS.moves + pokemon.types.length * CARD.rowHeight;
    const stoneHeight = member.stoneType === null ? 0 : STONE_HEIGHT;
    const heldBottom = drawHeld(member, movesBottom);
    const height = heldBottom + stoneHeight + CARD.padding;
    container.setY(Phaser.Math.Clamp(subject.y, 0, SCREEN.height - height - SPACING.tiny));
    placePanel(panel, { x: 0, y: 0, width: CARD.width, height });
    fitText(name, pokemon.name, NAME_WIDTH);
    level
      .setText(fillTemplate(text.run.level, member))
      .setColor(member.isMaxLevel ? COLORS.highlight : COLORS.text);
    drawTypes(pokemon);
    drawStats(member);
    drawStone(member, heldBottom);
  }

  function reveal() {
    pending = null;
    if (scene.input.activePointer.isDown) return;
    container.setVisible(true);
    draw();
  }

  function close() {
    pending?.remove();
    pending = null;
    container.setVisible(false);
  }

  function open(nextSubject) {
    close();
    subject = nextSubject;
    pending = scene.time.delayedCall(DURATIONS.tooltipDelay, reveal);
  }

  scene.input.on(Phaser.Input.Events.POINTER_DOWN, close);
  return {
    open,
    close,
    refresh() {
      if (container.visible) draw();
    },
  };
}
