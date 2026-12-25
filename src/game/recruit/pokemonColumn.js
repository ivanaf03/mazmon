import Phaser from 'phaser';
import { animationKey, resolveAction } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { fillTemplate } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';

const IDLE_ROW = 0;
const STAT_IDS = ['attack', 'health', 'speed'];
const LAYOUT = {
  spriteY: 26,
  spriteMaxSize: 44,
  maxScale: 2,
  nameY: 50,
  chipsY: 66,
  chip: { width: 60, height: 13, gap: 1 },
  firstLineY: 96,
  lineSpacing: 13,
};

export const COLUMN_HEIGHT = LAYOUT.firstLineY + (STAT_IDS.length + 1) * LAYOUT.lineSpacing;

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
    return [
      scene.add.rectangle(0, y, width, height, typeFillOf(typeChart, type)).setOrigin(0.5, 0),
      scene.add.text(0, y + height / 2, typeChart[type].name, TEXT_STYLES.chip).setOrigin(0.5),
    ];
  });
}

function lineTexts(pokemon, { health, text, compact }) {
  const statNames = compact ? text.recruit.shortStats : text.wiki.stats;
  const healthLine =
    health.current === 0 ? text.recruit.defeated : fillTemplate(text.run.health, health);
  const stats = STAT_IDS.map((stat) =>
    fillTemplate(text.recruit.stat, { name: statNames[stat], value: pokemon.stats[stat] }),
  );
  return [healthLine, ...stats];
}

export function createPokemonColumn(scene, { pokemon, health, typeChart, text, compact = false }) {
  const name = scene.add.text(0, LAYOUT.nameY, pokemon.name, TEXT_STYLES.body).setOrigin(0.5, 0);
  const lines = lineTexts(pokemon, { health, text, compact }).map((line, index) =>
    scene.add
      .text(0, LAYOUT.firstLineY + index * LAYOUT.lineSpacing, line, TEXT_STYLES.body)
      .setOrigin(0.5, 0),
  );
  return [createSprite(scene, pokemon), name, ...createChips(scene, pokemon, typeChart), ...lines];
}
