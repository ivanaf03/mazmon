import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { COLORS, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';
import { STAT_KEYS, describeSingleTypeBonus, describeStats, describeTraits } from './moveText.js';

const LAYOUT = {
  chip: { width: 80, height: 13 },
  chipY: 16,
  statsY: 36,
  lineHeight: 14,
  effectsGap: 8,
};
const BULLET = '- ';
const LINE_BREAK = '\n';
const BOTTOM_LEFT = [0, 1];

function wrapped(style, width) {
  return { ...style, wordWrap: { width } };
}

export function createMovePanel(scene, config) {
  const { x, y, width, bottom, text, typeChart, tileSize, singleTypeCooldownMultiplier } = config;
  const units = { text, tileSize };
  const movesText = text.wiki.moves;
  const name = scene.add.text(x, y, '', { ...TEXT_STYLES.body, color: COLORS.highlight });
  const chip = createTypeChip(scene, { x, y: y + LAYOUT.chipY, ...LAYOUT.chip });
  const stats = STAT_KEYS.map((key, index) =>
    scene.add.text(x, y + LAYOUT.statsY + index * LAYOUT.lineHeight, '', TEXT_STYLES.body),
  );
  const effectsY = y + LAYOUT.statsY + stats.length * LAYOUT.lineHeight + LAYOUT.effectsGap;
  scene.add.text(x, effectsY, movesText.effects, TEXT_STYLES.muted);
  const effects = scene.add.text(
    x,
    effectsY + LAYOUT.lineHeight,
    '',
    wrapped(TEXT_STYLES.body, width),
  );
  const noteText = describeSingleTypeBonus(singleTypeCooldownMultiplier, text);
  const note = scene.add
    .text(x, bottom, noteText, wrapped(TEXT_STYLES.muted, width))
    .setOrigin(...BOTTOM_LEFT);
  const fullSize = fontSizeOf(effects);

  function show(attack) {
    name.setText(attack.name);
    chip.show(typeChart, attack.type);
    describeStats(attack, units).forEach((line, index) => stats[index].setText(line));
    const traits = describeTraits(attack, units);
    const lines = traits.length > 0 ? traits.map((trait) => BULLET + trait) : [movesText.noEffects];
    effects.setText(lines.join(LINE_BREAK));
    shrinkText(effects, { height: bottom - note.height - effects.y }, fullSize);
  }

  return { show };
}
