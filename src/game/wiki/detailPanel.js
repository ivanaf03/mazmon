import Phaser from 'phaser';
import { statsAt } from '../../core/combat/stats.js';
import { pokemonNumber } from '../assets/pokemonSprites.js';
import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { createSlider } from '../ui/kit/slider.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { createDetailSprite } from './detailSprite.js';

const BEST_RATINGS = { stats: { attack: 100, health: 100, defense: 100, speed: 100 } };
const FIRST_LEVEL = 1;
const TOKEN_DIRECTIONS = 1;
const NO_NOTE = () => '';
const LAYOUT = {
  padding: 6,
  spriteCenterY: 36,
  spriteMaxSize: 58,
  nameY: 66,
  typesY: 83,
  chip: { width: 60, height: 13, gap: 4 },
  levelY: 97,
  slider: { offsetX: 60, offsetY: 8, width: 124 },
  firstStatY: 111,
  statSpacing: 12,
  statLabelWidth: 70,
  bar: { width: 82, height: 5, offsetY: 5, valueGap: 6 },
  rarityY: 159,
  floorsY: 171,
  noteY: 182,
  evolutionY: 208,
};

function createChip(scene, y) {
  const { width, height } = LAYOUT.chip;
  const box = scene.add.rectangle(0, y, width, height, FILLS.unknownType).setOrigin(0);
  const label = scene.add.text(0, y + height / 2, '', TEXT_STYLES.chip).setOrigin(0.5);
  return { box, label, fullSize: fontSizeOf(label) };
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
    shrinkText(chip.label, { width }, chip.fullSize);
  });
}

function createStatRow(scene, x, y, name) {
  const { bar, statLabelWidth } = LAYOUT;
  const barX = x + statLabelWidth;
  const barY = y + bar.offsetY;
  const label = scene.add.text(x, y, name, TEXT_STYLES.body);
  return {
    name: shrinkText(label, { width: statLabelWidth - SPACING.tiny }),
    track: scene.add.rectangle(barX, barY, bar.width, bar.height, FILLS.barTrack).setOrigin(0),
    fill: scene.add.rectangle(barX, barY, bar.width, bar.height, FILLS.barFill).setOrigin(0),
    value: scene.add.text(barX + bar.width + bar.valueGap, y, '', TEXT_STYLES.body),
  };
}

function setStat(row, { value, maximum }, unknownLabel) {
  const known = value !== null;
  row.fill.setVisible(known);
  if (known) row.fill.setSize((LAYOUT.bar.width * value) / maximum, LAYOUT.bar.height);
  row.value.setText(known ? String(value) : unknownLabel);
}

function typeLabels(pokemon, known, typeChart, unknownLabel) {
  if (!known) return [{ name: unknownLabel, fill: FILLS.unknownType }];
  return pokemon.types.map((type) => ({
    name: typeChart[type].name,
    fill: Phaser.Display.Color.HexStringToColor(typeChart[type].color).color,
  }));
}

function allyFloorsText({ isExclusive }, floors, wording) {
  if (isExclusive) return wording.exclusive;
  if (floors.length === 0) return wording.none;
  const template = floors.length > 1 ? wording.range : wording.single;
  return fillTemplate(template, { first: floors[0], last: floors.at(-1) });
}

export function createDetailPanel(scene, config) {
  const { x, y, width, height, text, typeChart, allyFloorsOf, isKnown, loadOptions } = config;
  const { formulas, maxLevel = FIRST_LEVEL, onEvolution = null, noteOf = NO_NOTE } = config;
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
    level: scene.add.text(left, y + LAYOUT.levelY, '', TEXT_STYLES.body),
    rarity: scene.add.text(left, y + LAYOUT.rarityY, '', TEXT_STYLES.body),
    floors: scene.add.text(left, y + LAYOUT.floorsY, '', TEXT_STYLES.body),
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
  let level = FIRST_LEVEL;
  let shown = null;
  const slider = maxLevel > FIRST_LEVEL ? createLevelSlider() : null;
  const evolution = onEvolution ? createEvolutionButton() : null;
  const parts = [
    ...Object.values(lines),
    ...(slider?.parts ?? []),
    ...chips.flatMap(({ box, label }) => [box, label]),
    ...stats.flatMap(Object.values),
  ];

  function createLevelSlider() {
    return createSlider(scene, {
      x: left + LAYOUT.slider.offsetX,
      y: y + LAYOUT.levelY + LAYOUT.slider.offsetY,
      width: LAYOUT.slider.width,
      minimum: FIRST_LEVEL,
      maximum: maxLevel,
      value: level,
      onChange: (next) => {
        level = next;
        writeStats();
      },
    });
  }

  function createEvolutionButton() {
    return createButton(scene, {
      x: centerX,
      y: y + LAYOUT.evolutionY,
      label: wikiText.evolution.open,
      variant: BUTTON_VARIANTS.plain,
      onPress: () => onEvolution(shown),
    });
  }

  function writeStats() {
    lines.level.setText(fillTemplate(text.run.level, { level }));
    if (!shown) return;
    const values = isKnown(shown) ? statsAt(shown, level, formulas) : null;
    const best = statsAt(BEST_RATINGS, level, formulas);
    stats.forEach((row, index) => {
      const name = statNames[index];
      setStat(row, { value: values?.[name] ?? null, maximum: best[name] }, wikiText.unknown);
    });
  }

  function writeLines(pokemon, known) {
    lines.number.setText(fillTemplate(wikiText.number, { number: pokemonNumber(pokemon.id) }));
    lines.name.setText(known ? pokemon.name : wikiText.unknown);
    lines.rarity.setText(fillTemplate(wikiText.rarity, { rarity: text.rarities[pokemon.rarity] }));
    lines.floors.setText(allyFloorsText(pokemon, allyFloorsOf(pokemon), wikiText.allyFloors));
    const token = pokemon.sprite?.directions === TOKEN_DIRECTIONS ? wikiText.token : '';
    lines.note.setText(noteOf(pokemon) || token);
  }

  function show(pokemon) {
    const known = isKnown(pokemon);
    shown = pokemon;
    evolution?.setVisible(true);
    parts.forEach((part) => part.setVisible(true));
    writeLines(pokemon, known);
    placeChips(chips, typeLabels(pokemon, known, typeChart, wikiText.unknown), centerX);
    writeStats();
    sprite.show(pokemon, !known);
  }

  function clear() {
    shown = null;
    evolution?.setVisible(false);
    parts.forEach((part) => part.setVisible(false));
    sprite.hide();
  }

  return {
    show,
    clear,
    changeLevel: (step) => slider?.changeBy(step),
    release: sprite.release,
  };
}
