import { createTabs } from '../ui/kit/tabs.js';
import { goTo } from '../ui/sceneTransition.js';
import { SPACING } from '../ui/theme.js';

const BACK_BUTTON_WIDTH = 86;

const WIKI_TABS = [
  { key: 'pokemon', scene: 'Wiki' },
  { key: 'legends', scene: 'WikiLegends' },
  { key: 'types', scene: 'WikiTypes' },
  { key: 'moves', scene: 'WikiMoves' },
  { key: 'biomes', scene: 'WikiBiomes' },
  { key: 'bosses', scene: 'WikiBosses' },
  { key: 'items', scene: 'WikiItems' },
  { key: 'stones', scene: 'WikiStones' },
];

export function addWikiTabs(scene, { x, y, width, text, current }) {
  createTabs(scene, {
    x,
    y,
    width,
    gap: SPACING.medium,
    reserved: BACK_BUTTON_WIDTH,
    labels: WIKI_TABS.map((tab) => text.wiki.tabs[tab.key]),
    current: WIKI_TABS.findIndex((tab) => tab.key === current),
    onSelect: (index) => goTo(scene, WIKI_TABS[index].scene),
  });
}
