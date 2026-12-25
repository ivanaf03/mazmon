import { fillTemplate } from '../ui/format.js';
import { COLORS, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';
import { describeEffects } from './moveText.js';

const LAYOUT = {
  chip: { width: 80, height: 13 },
  chipY: 16,
  firstY: 34,
};
const LINE_BREAK = '\n';

function wrapped(style, width) {
  return { ...style, wordWrap: { width } };
}

function phaseLines(pattern, text) {
  return [text.firstPhase, pattern.description.first, text.secondPhase, pattern.description.second];
}

export function createBossPanel(scene, config) {
  const { x, y, width, text, typeChart, tileSize, attackForType, bossesOfType } = config;
  const bossesText = text.wiki.bosses;
  const traits = { ...text.wiki.moves.traits, heal: bossesText.heal };
  const name = scene.add.text(x, y, '', { ...TEXT_STYLES.body, color: COLORS.highlight });
  const chip = createTypeChip(scene, { x, y: y + LAYOUT.chipY, ...LAYOUT.chip });
  const body = scene.add.text(x, y + LAYOUT.firstY, '', wrapped(TEXT_STYLES.body, width));

  function effectsLine(pattern) {
    const effects = describeEffects(pattern.effects, { traits, units: { text, tileSize } });
    return `${bossesText.effects} ${effects.length > 0 ? effects.join(bossesText.listSeparator) : bossesText.noEffects}`;
  }

  function bossesLine(type) {
    const names = bossesOfType(type).map((pokemon) => pokemon.name);
    return `${bossesText.bossesTitle} ${names.length > 0 ? names.join(bossesText.listSeparator) : bossesText.noBosses}`;
  }

  function show(pattern) {
    name.setText(pattern.name);
    chip.show(typeChart, pattern.type);
    body.setText(
      [
        ...phaseLines(pattern, bossesText),
        effectsLine(pattern),
        fillTemplate(bossesText.move, { move: attackForType(pattern.type).name }),
        bossesLine(pattern.type),
      ].join(LINE_BREAK),
    );
  }

  return { show };
}
