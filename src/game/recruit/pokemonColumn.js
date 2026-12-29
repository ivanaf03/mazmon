import Phaser from 'phaser';
import { animationKey, resolveAction } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { stoneKeyFor } from '../assets/stones.js';
import { fitText, shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';

const IDLE_ROW = 0;
const STAT_IDS = ['attack', 'defense', 'speed'];
const FIXED_LINES = 2;
const COMPACT_NAME_WIDTH = 62;
const STONE = { x: 24, y: 12, scale: 0.5 };
const LAYOUT = {
  spriteY: 26,
  spriteMaxSize: 44,
  maxScale: 2,
  nameY: 50,
  chipsY: 66,
  chip: { width: 60, height: 13, gap: 1 },
  firstLineY: 96,
  lineSpacing: 12,
};

export const COLUMN_HEIGHT =
  LAYOUT.firstLineY + (STAT_IDS.length + FIXED_LINES) * LAYOUT.lineSpacing;

function spriteScale(frame) {
  const side = Math.max(frame.frameWidth, frame.frameHeight);
  return Phaser.Math.Clamp(Math.floor(LAYOUT.spriteMaxSize / side), 1, LAYOUT.maxScale);
}

function createSprite(scene, pokemon) {
  const textureKey = textureKeyFor(pokemon.id);
  const spriteData = spriteDataFor(scene, textureKey);
  const action = resolveAction(spriteData, 'idle');
  return scene.add
    .sprite(0, LAYOUT.spriteY, textureKey)
    .setScale(spriteScale(spriteData.animations[action]))
    .play(animationKey(textureKey, action, IDLE_ROW));
}

function createChips(scene, pokemon, typeChart) {
  const { width, height, gap } = LAYOUT.chip;
  return pokemon.types.flatMap((type, index) => {
    const y = LAYOUT.chipsY + index * (height + gap);
    const label = scene.add.text(0, y + height / 2, typeChart[type].name, TEXT_STYLES.chip);
    return [
      scene.add.rectangle(0, y, width, height, typeFillOf(typeChart, type)).setOrigin(0.5, 0),
      shrinkText(label.setOrigin(0.5), { width }),
    ];
  });
}

function createStone(scene, stoneType) {
  if (stoneType === null) return [];
  return [scene.add.image(STONE.x, STONE.y, stoneKeyFor(stoneType)).setScale(STONE.scale)];
}

function lineTexts({ member, stats }, { text, compact }) {
  const statNames = compact ? text.recruit.shortStats : text.wiki.stats;
  const { health, level } = member;
  const healthTemplate = compact ? text.run.slotHealth : text.run.health;
  const healthLine =
    health.current === 0 ? text.recruit.defeated : fillTemplate(healthTemplate, health);
  const statLines = STAT_IDS.map((stat) =>
    fillTemplate(text.recruit.stat, { name: statNames[stat], value: stats[stat] }),
  );
  return [fillTemplate(text.run.level, { level }), healthLine, ...statLines];
}

export function createPokemonColumn(scene, { entry, typeChart, text, compact = false }) {
  const { pokemon, stoneType } = entry;
  const name = scene.add.text(0, LAYOUT.nameY, pokemon.name, TEXT_STYLES.body).setOrigin(0.5, 0);
  shrinkText(name, { height: LAYOUT.chipsY - LAYOUT.nameY + 1 });
  if (compact) fitText(name, pokemon.name, COMPACT_NAME_WIDTH);
  const lines = lineTexts(entry, { text, compact }).map((line, index) =>
    scene.add
      .text(0, LAYOUT.firstLineY + index * LAYOUT.lineSpacing, line, TEXT_STYLES.body)
      .setOrigin(0.5, 0),
  );
  return [
    createSprite(scene, pokemon),
    ...createStone(scene, stoneType),
    name,
    ...createChips(scene, pokemon, typeChart),
    ...lines,
  ];
}
