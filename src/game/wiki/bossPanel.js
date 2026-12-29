import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { COLORS, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';

const LAYOUT = {
  chip: { width: 80, height: 13 },
  chipY: 16,
  firstY: 34,
};
const LINE_BREAK = '\n';

function wrapped(style, width) {
  return { ...style, wordWrap: { width } };
}

function patternLine({ name, description, phases }, text) {
  return fillTemplate(phases.first ? text.pattern : text.latePattern, { name, description });
}

export function createBossPanel(scene, config) {
  const { x, y, width, bottom, text, typeChart, attackForType, bossesOfType } = config;
  const bossesText = text.wiki.bosses;
  const name = scene.add.text(x, y, '', { ...TEXT_STYLES.body, color: COLORS.highlight });
  const chip = createTypeChip(scene, { x, y: y + LAYOUT.chipY, ...LAYOUT.chip });
  const body = scene.add.text(x, y + LAYOUT.firstY, '', wrapped(TEXT_STYLES.body, width));
  const fullSize = fontSizeOf(body);

  function bossesLine(type) {
    const names = bossesOfType(type).map((pokemon) => pokemon.name);
    return `${bossesText.bossesTitle} ${names.length > 0 ? names.join(bossesText.listSeparator) : bossesText.noBosses}`;
  }

  function show({ type, name: title, patterns }) {
    name.setText(title);
    chip.show(typeChart, type);
    body.setText(
      [
        ...patterns.map((pattern) => patternLine(pattern, bossesText)),
        fillTemplate(bossesText.move, { move: attackForType(type).name }),
        bossesLine(type),
      ].join(LINE_BREAK),
    );
    shrinkText(body, { height: bottom - body.y }, fullSize);
  }

  return { show };
}
