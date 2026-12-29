import Phaser from 'phaser';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { rarityLabel } from './rarityEffects.js';
import { fitText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { createPanel } from '../ui/kit/panel.js';
import { createTypeChip } from '../ui/typeChip.js';
import { CAPSULE_MACHINE, DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const DEPTH = 60;
const PORTRAIT_SCALE = 2;
const ROWS = { tag: 6, portrait: 64, name: 104, chips: 120, rarity: 136, stats: 152 };
const CHIP = { width: 58, height: 13, gap: 2 };
const STAT_LINES = [
  ['attack', 'health'],
  ['defense', 'speed'],
];
const STAT_SEPARATOR = ' - ';
const FRAME_INSET = 2;
const TAG_MARGIN = 6;

function colorString(color) {
  return Phaser.Display.Color.IntegerToColor(color).rgba;
}

function cardArea() {
  const { width, height, y } = CAPSULE_LAYOUT.reveal;
  return { x: (VIEW.width - width) / 2, y, width, height };
}

function statLabel(stat, pokemon, text) {
  return fillTemplate(text.recruit.stat, {
    name: text.recruit.shortStats[stat],
    value: pokemon.stats[stat],
  });
}

function statBlock(pokemon, text) {
  return STAT_LINES.map((line) =>
    line.map((stat) => statLabel(stat, pokemon, text)).join(STAT_SEPARATOR),
  ).join('\n');
}

function addChips(scene, { pokemon, typeChart, area }) {
  const total = pokemon.types.length * CHIP.width + (pokemon.types.length - 1) * CHIP.gap;
  const left = area.x + (area.width - total) / 2;
  return pokemon.types.flatMap((type, index) => {
    const chip = createTypeChip(scene, {
      x: left + index * (CHIP.width + CHIP.gap),
      y: area.y + ROWS.chips,
      width: CHIP.width,
      height: CHIP.height,
    });
    chip.show(typeChart, type);
    return [chip.box, chip.text];
  });
}

function tagOf({ isNew, unlockedLeader }, text) {
  if (unlockedLeader) return fillTemplate(text.capsule.unlocksLeader, unlockedLeader);
  return isNew ? text.capsule.isNew : text.capsule.repeated;
}

function addLines(scene, { pokemon, pull, text, area }) {
  const centerX = area.x + area.width / 2;
  const line = (y, label, style) =>
    scene.add.text(centerX, area.y + y, label, style).setOrigin(0.5, 0);
  const tag = line(ROWS.tag, '', pull.isNew ? TEXT_STYLES.success : TEXT_STYLES.muted);
  fitText(tag, tagOf(pull, text), area.width - TAG_MARGIN * 2);
  return [
    tag,
    line(ROWS.name, pokemon.name, TEXT_STYLES.accent),
    line(ROWS.rarity, rarityLabel(text, pokemon.rarity), {
      ...TEXT_STYLES.body,
      color: colorString(pull.color),
    }),
    line(ROWS.stats, statBlock(pokemon, text), { ...TEXT_STYLES.body, align: 'center' }),
  ];
}

function revealPortrait(scene, { key, area, silhouetteMs }) {
  const position = { x: area.x + area.width / 2, y: area.y + ROWS.portrait };
  const portrait = scene.add
    .image(position.x, position.y, key)
    .setScale(PORTRAIT_SCALE)
    .setAlpha(0);
  const silhouette = scene.add
    .image(position.x, position.y, key)
    .setScale(PORTRAIT_SCALE)
    .setTint(CAPSULE_MACHINE.silhouette)
    .setTintMode(Phaser.TintModes.FILL)
    .setAlpha(0);
  scene.tweens.chain({
    tweens: [
      { targets: silhouette, alpha: 1, duration: DURATIONS.medium },
      { targets: portrait, alpha: 1, duration: DURATIONS.fast },
      { targets: silhouette, alpha: 0, duration: DURATIONS.slow, delay: silhouetteMs },
    ],
  });
  return [portrait, silhouette];
}

export function createRevealCard(
  scene,
  { pokemon, pull, text, typeChart, portraits, silhouetteMs },
) {
  const area = cardArea();
  const frame = scene.add
    .rectangle(
      area.x + FRAME_INSET,
      area.y + FRAME_INSET,
      area.width - FRAME_INSET * 2,
      area.height - FRAME_INSET * 2,
    )
    .setOrigin(0)
    .setStrokeStyle(1, pull.color);
  const parts = [
    createPanel(scene, area, { fill: FILLS.panel }),
    frame,
    ...addLines(scene, { pokemon, pull, text, area }),
    ...addChips(scene, { pokemon, typeChart, area }),
  ];
  const container = scene.add.container(0, 0, parts).setDepth(DEPTH).setAlpha(0);
  scene.tweens.add({ targets: container, alpha: 1, duration: DURATIONS.medium });
  portraits.request(pokemon, (key) => {
    if (container.active) container.add(revealPortrait(scene, { key, area, silhouetteMs }));
  });
  return { destroy: () => container.destroy() };
}
