import { relationsOf } from '../../core/wiki/typeRelations.js';
import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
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
const HELP_HEIGHT = 42;
const FULL_PERCENT = 100;
const TEXT_SLACK = 3;

function wrapped(style, width) {
  return { ...style, wordWrap: { width } };
}

export function createTypePanel(scene, config) {
  const { x, y, width, bottom, text, typeChart, multipliers } = config;
  const typesText = text.wiki.types;
  const chip = createTypeChip(scene, { x, y, ...LAYOUT.chip });
  const pair = scene.add.text(x, y + LAYOUT.pairY, '', wrapped(TEXT_STYLES.body, width));
  const relationY = (index) => y + LAYOUT.firstRelationY + index * LAYOUT.relationSpacing;
  const lists = RELATION_KEYS.map((key, index) => {
    scene.add.text(x, relationY(index), typesText.relations[key], TEXT_STYLES.muted);
    const listY = relationY(index) + LAYOUT.listOffsetY;
    return scene.add.text(x, listY, '', wrapped(TEXT_STYLES.body, width));
  });
  const help = scene.add
    .text(x, bottom, typesText.help, wrapped(TEXT_STYLES.muted, width))
    .setOrigin(...BOTTOM_LEFT);
  shrinkText(help, { height: HELP_HEIGHT });
  const fullSize = fontSizeOf(pair);
  const lowerEdges = [...RELATION_KEYS.keys()].slice(1).map(relationY);
  const listEdges = [...lowerEdges, bottom - help.height];

  const nameOf = (typeId) => typeChart[typeId].name;
  const listOf = (typeIds) =>
    typeIds.length > 0 ? typeIds.map(nameOf).join(LIST_SEPARATOR) : typesText.none;

  function describePair(attacker, defender, matchup) {
    const percent = formatPercent(multipliers[matchup] * FULL_PERCENT, text);
    return fillTemplate(typesText.pair, {
      attacker: nameOf(attacker),
      defender: nameOf(defender),
      matchup: fillTemplate(typesText.matchups[matchup], { percent }),
    });
  }

  function show({ attacker, defender, matchup }) {
    chip.show(typeChart, attacker);
    pair.setText(describePair(attacker, defender, matchup));
    shrinkText(pair, { height: relationY(0) - pair.y + TEXT_SLACK }, fullSize);
    const relations = relationsOf(typeChart, attacker);
    lists.forEach((list, index) => {
      list.setText(listOf(relations[RELATION_KEYS[index]]));
      shrinkText(list, { height: listEdges[index] - list.y + TEXT_SLACK }, fullSize);
    });
  }

  return { show };
}
