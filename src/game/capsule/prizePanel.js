import Phaser from 'phaser';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { createShelf } from './shelf.js';
import { listenNavigation } from '../../platform/input.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROWS = { title: 4, note: 22, firstOdd: 62 };
const LINE_HEIGHT = 16;
const TAB_KEY = 'TAB';

function createOdds(scene, { text, chances }) {
  const area = CAPSULE_LAYOUT.right;
  const left = area.x + SPACING.medium;
  const lines = Object.entries(chances).map(([rarity, chance], index) =>
    scene.add.text(
      left,
      area.y + ROWS.firstOdd + index * LINE_HEIGHT,
      fillTemplate(text.capsule.oddsLine, {
        rarity: text.rarities[rarity],
        chance: formatPercent(chance, text),
      }),
      TEXT_STYLES.body,
    ),
  );
  const parts = [
    scene.add.text(left, area.y + ROWS.title, text.capsule.odds, TEXT_STYLES.accent),
    scene.add.text(left, area.y + ROWS.note, text.capsule.oddsNote, {
      ...TEXT_STYLES.muted,
      wordWrap: { width: area.width - SPACING.medium * 2 },
    }),
    ...lines,
  ];
  return { setVisible: (visible) => parts.forEach((part) => part.setVisible(visible)) };
}

export function createPrizePanel(scene, { text, chances, portraits, pokedex, rules }) {
  const area = CAPSULE_LAYOUT.right;
  createPanel(scene, area);
  const shelf = createShelf(scene, { text, portraits, pokedex, rules });
  const odds = createOdds(scene, { text, chances });
  let showsOdds = false;
  const button = createButton(scene, {
    x: area.x + area.width / 2,
    y: area.y + CAPSULE_LAYOUT.panelButtonY,
    label: text.capsule.showOdds,
    variant: BUTTON_VARIANTS.plain,
    onPress: () => toggle(),
  });

  function render() {
    shelf.setVisible(!showsOdds);
    odds.setVisible(showsOdds);
    button.setLabel(showsOdds ? text.capsule.showShelf : text.capsule.showOdds);
  }

  function toggle() {
    showsOdds = !showsOdds;
    render();
  }

  scene.input.keyboard.addCapture(TAB_KEY);
  const stop = listenNavigation(scene.input.keyboard, { nextTab: () => button.press() });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  render();
  return { showRecent: (collection) => shelf.showRecent(collection) };
}
