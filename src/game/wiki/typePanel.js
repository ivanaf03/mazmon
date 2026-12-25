import { relationsOf } from '../../core/wiki/typeRelations.js';
import { fillTemplate, formatNumber } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';

const LAYOUT = {
  chip: { width: 80, height: 13 },
  pairY: 16,
  firstRelationY: 44,
  relationSpacing: 40,
  listOffsetY: 12,
};
const RELATION_KEYS = ['effectiveAgainst', 'resistedBy', 'weakTo', 'resists'];
const LIST_SEPARATOR = ', ';
const BOTTOM_LEFT = [0, 1];

function wrapped(style, width) {
  return { ...style, wordWrap: { width } };
}

export function createTypePanel(scene, config) {
  const { x, y, width, bottom, text, typeChart, multipliers } = config;
  const typesText = text.wiki.types;
  const chip = createTypeChip(scene, { x, y, ...LAYOUT.chip });
  const pair = scene.add.text(x, y + LAYOUT.pairY, '', wrapped(TEXT_STYLES.body, width));
  const lists = RELATION_KEYS.map((key, index) => {
    const labelY = y + LAYOUT.firstRelationY + index * LAYOUT.relationSpacing;
    scene.add.text(x, labelY, typesText.relations[key], TEXT_STYLES.muted);
    return scene.add.text(x, labelY + LAYOUT.listOffsetY, '', wrapped(TEXT_STYLES.body, width));
  });
  scene.add
    .text(x, bottom, typesText.help, wrapped(TEXT_STYLES.muted, width))
    .setOrigin(...BOTTOM_LEFT);

  const nameOf = (typeId) => typeChart[typeId].name;
  const listOf = (typeIds) =>
    typeIds.length > 0 ? typeIds.map(nameOf).join(LIST_SEPARATOR) : typesText.none;

  function describePair(attacker, defender, matchup) {
    const multiplier = formatNumber(multipliers[matchup], text);
    return fillTemplate(typesText.pair, {
      attacker: nameOf(attacker),
      defender: nameOf(defender),
      matchup: fillTemplate(typesText.matchups[matchup], { multiplier }),
    });
  }

  function show({ attacker, defender, matchup }) {
    chip.show(typeChart, attacker);
    pair.setText(describePair(attacker, defender, matchup));
    const relations = relationsOf(typeChart, attacker);
    lists.forEach((list, index) => list.setText(listOf(relations[RELATION_KEYS[index]])));
  }

  return { show };
}
