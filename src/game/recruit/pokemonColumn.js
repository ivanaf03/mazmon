import { animationKey, resolveAction } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { standIn } from '../assets/portraitStand.js';
import { stoneKeyFor } from '../assets/stones.js';
import { fitText, shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';

const IDLE_ROW = 0;
const STAT_IDS = ['attack', 'defense', 'speed'];
const FIXED_LINES = 2;
const COMPACT_NAME_WIDTH = 62;
const STONE_SCALE = 0.5;
const LAYOUT = {
  chip: { width: 60, height: 13, gap: 1 },
  nameHeight: 17,
  firstLineY: 96,
  lineSpacing: 12,
};
const ARRANGEMENTS = {
  compact: {
    stand: { top: 0, height: 50, largestScale: 1 },
    nameY: 50,
    chipsY: 66,
    stone: { x: 24, y: 12 },
    isStacked: true,
  },
  wide: {
    stand: { top: 0, height: 64 },
    nameY: 64,
    chipsY: 80,
    stone: { x: 52, y: 14 },
    isStacked: false,
  },
};

export const COLUMN_HEIGHT =
  LAYOUT.firstLineY + (STAT_IDS.length + FIXED_LINES) * LAYOUT.lineSpacing;

function createSprite(scene, pokemon, stand) {
  const textureKey = textureKeyFor(pokemon.id);
  const spriteData = spriteDataFor(scene, textureKey);
  const action = resolveAction(spriteData, 'idle');
  const sprite = scene.add
    .sprite(0, 0, textureKey)
    .play(animationKey(textureKey, action, IDLE_ROW));
  return standIn(sprite, spriteData, stand);
}

function chipPosition({ index, count }, { chipsY, isStacked }) {
  const { width, height, gap } = LAYOUT.chip;
  if (isStacked) return { x: -width / 2, y: chipsY + index * (height + gap) };
  const rowWidth = count * (width + gap) - gap;
  return { x: index * (width + gap) - rowWidth / 2, y: chipsY };
}

function createChips(scene, { types }, { typeChart, arrangement }) {
  const { width, height } = LAYOUT.chip;
  return types.flatMap((type, index) => {
    const position = chipPosition({ index, count: types.length }, arrangement);
    const chip = createTypeChip(scene, { ...position, width, height });
    chip.show(typeChart, type);
    return [chip.box, chip.text];
  });
}

function createStone(scene, stoneType, { x, y }) {
  if (stoneType === null) return [];
  return [scene.add.image(x, y, stoneKeyFor(stoneType)).setScale(STONE_SCALE)];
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
  const arrangement = compact ? ARRANGEMENTS.compact : ARRANGEMENTS.wide;
  const name = scene.add
    .text(0, arrangement.nameY, pokemon.name, TEXT_STYLES.body)
    .setOrigin(0.5, 0);
  shrinkText(name, { height: LAYOUT.nameHeight });
  if (compact) fitText(name, pokemon.name, COMPACT_NAME_WIDTH);
  const lines = lineTexts(entry, { text, compact }).map((line, index) =>
    scene.add
      .text(0, LAYOUT.firstLineY + index * LAYOUT.lineSpacing, line, TEXT_STYLES.body)
      .setOrigin(0.5, 0),
  );
  return [
    createSprite(scene, pokemon, arrangement.stand),
    ...createStone(scene, stoneType, arrangement.stone),
    name,
    ...createChips(scene, pokemon, { typeChart, arrangement }),
    ...lines,
  ];
}
