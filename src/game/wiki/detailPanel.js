import Phaser from 'phaser';
import { chanceOf } from '../../core/recruit/rarity.js';
import { pokemonNumber } from '../assets/pokemonSprites.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { createPanel } from '../ui/kit/panel.js';
import { FILLS, TEXT_STYLES } from '../ui/theme.js';
import { createDetailSprite } from './detailSprite.js';

const MAX_STAT = 100;
const MISSING_SPRITE = 'missing';
const LAYOUT = {
  padding: 6,
  spriteCenterY: 52,
  spriteMaxSize: 80,
  nameY: 94,
  typesY: 110,
  chip: { width: 60, height: 13, gap: 4 },
  firstStatY: 128,
  statSpacing: 14,
  statLabelWidth: 60,
  bar: { width: 92, height: 5, offsetY: 5, valueGap: 6 },
  rarityY: 172,
  chanceY: 186,
  noteY: 202,
};

function createChip(scene, y) {
  const { width, height } = LAYOUT.chip;
  const box = scene.add.rectangle(0, y, width, height, FILLS.unknownType).setOrigin(0);
  const label = scene.add.text(0, y + height / 2, '', TEXT_STYLES.chip).setOrigin(0.5);
  return { box, label };
}

function placeChips(chips, labels, centerX) {
  const { width, gap } = LAYOUT.chip;
  const startX = centerX - (labels.length * width + (labels.length - 1) * gap) / 2;
  chips.forEach((chip, index) => {
    const label = labels[index];
    chip.box.setVisible(Boolean(label));
    chip.label.setVisible(Boolean(label));
    if (!label) return;
    const chipX = startX + index * (width + gap);
    chip.box.setX(chipX).setFillStyle(label.fill);
    chip.label.setX(chipX + width / 2).setText(label.name);
  });
}

function createStatRow(scene, x, y, name) {
  const { bar, statLabelWidth } = LAYOUT;
  const barX = x + statLabelWidth;
  const barY = y + bar.offsetY;
  return {
    name: scene.add.text(x, y, name, TEXT_STYLES.body),
    track: scene.add.rectangle(barX, barY, bar.width, bar.height, FILLS.barTrack).setOrigin(0),
    fill: scene.add.rectangle(barX, barY, bar.width, bar.height, FILLS.barFill).setOrigin(0),
    value: scene.add.text(barX + bar.width + bar.valueGap, y, '', TEXT_STYLES.body),
  };
}

function setStat(row, value, unknownLabel) {
  const known = value !== null;
  row.fill.setVisible(known);
  if (known) row.fill.setSize((LAYOUT.bar.width * value) / MAX_STAT, LAYOUT.bar.height);
  row.value.setText(known ? String(value) : unknownLabel);
}

function typeLabels(pokemon, known, typeChart, unknownLabel) {
  if (!known) return [{ name: unknownLabel, fill: FILLS.unknownType }];
  return pokemon.types.map((type) => ({
    name: typeChart[type].name,
    fill: Phaser.Display.Color.HexStringToColor(typeChart[type].color).color,
  }));
}

export function createDetailPanel(scene, config) {
  const { x, y, width, height, text, typeChart, chances, isKnown, loadOptions } = config;
  const left = x + LAYOUT.padding;
  const centerX = x + width / 2;
  const wikiText = text.wiki;
  createPanel(scene, { x, y, width, height });
  const sprite = createDetailSprite(scene, {
    x: centerX,
    y: y + LAYOUT.spriteCenterY,
    maxSize: LAYOUT.spriteMaxSize,
    loadOptions,
  });
  const lines = {
    number: scene.add.text(left, y + LAYOUT.padding, '', TEXT_STYLES.muted),
    name: scene.add.text(centerX, y + LAYOUT.nameY, '', TEXT_STYLES.body).setOrigin(0.5, 0),
    rarity: scene.add.text(left, y + LAYOUT.rarityY, '', TEXT_STYLES.body),
    chance: scene.add.text(left, y + LAYOUT.chanceY, '', TEXT_STYLES.body),
    note: scene.add.text(left, y + LAYOUT.noteY, '', TEXT_STYLES.muted),
  };
  const chips = [createChip(scene, y + LAYOUT.typesY), createChip(scene, y + LAYOUT.typesY)];
  const statNames = Object.keys(wikiText.stats);
  const stats = statNames.map((stat, index) =>
    createStatRow(
      scene,
      left,
      y + LAYOUT.firstStatY + index * LAYOUT.statSpacing,
      wikiText.stats[stat],
    ),
  );
  const parts = [
    ...Object.values(lines),
    ...chips.flatMap(Object.values),
    ...stats.flatMap(Object.values),
  ];

  function writeLines(pokemon, known) {
    const chance = formatPercent(chanceOf(chances, pokemon), text);
    lines.number.setText(fillTemplate(wikiText.number, { number: pokemonNumber(pokemon.id) }));
    lines.name.setText(known ? pokemon.name : wikiText.unknown);
    lines.rarity.setText(fillTemplate(wikiText.rarity, { rarity: text.rarities[pokemon.rarity] }));
    lines.chance.setText(fillTemplate(wikiText.chance, { chance }));
    lines.note.setText(pokemon.spriteStatus === MISSING_SPRITE ? wikiText.token : '');
  }

  function show(pokemon) {
    const known = isKnown(pokemon);
    parts.forEach((part) => part.setVisible(true));
    writeLines(pokemon, known);
    placeChips(chips, typeLabels(pokemon, known, typeChart, wikiText.unknown), centerX);
    stats.forEach((row, index) =>
      setStat(row, known ? pokemon.stats[statNames[index]] : null, wikiText.unknown),
    );
    sprite.show(pokemon, !known);
  }

  function clear() {
    parts.forEach((part) => part.setVisible(false));
    sprite.hide();
  }

  return { show, clear, release: sprite.release };
}
