import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createButton } from '../ui/button.js';
import { FILLS } from '../ui/style.js';

const WIKI_TABS = [
  { key: 'pokemon', scene: 'Wiki' },
  { key: 'types', scene: 'WikiTypes' },
  { key: 'moves', scene: 'WikiMoves' },
  { key: 'biomes', scene: 'WikiBiomes' },
  { key: 'bosses', scene: 'WikiBosses' },
];
const TOP_LEFT = [0, 0];
const TAB_GAP = 12;
const DIVIDER_OFFSET_Y = 14;
const DIVIDER_HEIGHT = 1;
const TAB_KEY = 'TAB';

export function addWikiTabs(scene, { x, y, width, text, current }) {
  const currentIndex = WIKI_TABS.findIndex((tab) => tab.key === current);
  const open = (index) => {
    const tab = WIKI_TABS[Phaser.Math.Wrap(index, 0, WIKI_TABS.length)];
    if (tab.key !== current) scene.scene.start(tab.scene);
  };
  let tabX = x;
  WIKI_TABS.forEach((tab, index) => {
    const isCurrent = index === currentIndex;
    const button = createButton(scene, {
      x: tabX,
      y,
      label: text.wiki.tabs[tab.key],
      origin: TOP_LEFT,
      onPress: () => open(index),
      onOut: () => button.setHighlighted(isCurrent),
    });
    button.setHighlighted(isCurrent);
    tabX += button.width() + TAB_GAP;
  });
  scene.add.rectangle(x, y + DIVIDER_OFFSET_Y, width, DIVIDER_HEIGHT, FILLS.divider).setOrigin(0);
  scene.input.keyboard.addCapture(TAB_KEY);
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    nextTab: () => open(currentIndex + 1),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
}
