import { capsuleKey } from './capsuleAssets.js';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROWS = { coins: 6, divider: 24, odds: 28, note: 42, firstOdd: 68, help: 166 };
const LINE_HEIGHT = 13;
const COIN_ICON_WIDTH = 12;

function addOdds(scene, { text, chances, left, top }) {
  const area = CAPSULE_LAYOUT.left;
  scene.add.text(left, top + ROWS.odds, text.capsule.odds, TEXT_STYLES.accent);
  scene.add.text(left, top + ROWS.note, text.capsule.oddsNote, {
    ...TEXT_STYLES.muted,
    wordWrap: { width: area.width - SPACING.medium * 2 },
  });
  Object.entries(chances).forEach(([rarity, chance], index) => {
    const line = fillTemplate(text.capsule.oddsLine, {
      rarity: text.rarities[rarity],
      chance: formatPercent(chance, text),
    });
    scene.add.text(left, top + ROWS.firstOdd + index * LINE_HEIGHT, line, TEXT_STYLES.body);
  });
}

export function createSidePanel(scene, { text, chances, onHelp }) {
  const area = CAPSULE_LAYOUT.left;
  const left = area.x + SPACING.medium;
  createPanel(scene, area);
  scene.add.image(left, area.y + ROWS.coins + SPACING.small, capsuleKey('coin')).setOrigin(0, 0);
  const coins = scene.add.text(left + COIN_ICON_WIDTH, area.y + ROWS.coins, '', TEXT_STYLES.accent);
  scene.add
    .rectangle(left, area.y + ROWS.divider, area.width - SPACING.medium * 2, 1, FILLS.divider)
    .setOrigin(0);
  addOdds(scene, { text, chances, left, top: area.y });
  createButton(scene, {
    x: area.x + area.width / 2,
    y: area.y + ROWS.help,
    label: text.capsule.help,
    variant: BUTTON_VARIANTS.plain,
    onPress: onHelp,
  });
  return { setCoins: (count) => coins.setText(fillTemplate(text.capsule.coins, { coins: count })) };
}
