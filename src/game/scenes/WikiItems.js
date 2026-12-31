import Phaser from 'phaser';
import { REWARD_KINDS, rewardChance } from '../../core/dungeon/rewards.js';
import { listenNavigation } from '../../platform/input.js';
import { itemKeyFor } from '../assets/items.js';
import { addBackControl } from '../ui/backControl.js';
import { createItemGrid } from '../ui/itemGrid.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { createItemPanel } from '../wiki/itemPanel.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const NO_CAPTION = '';
const LAYOUT = {
  grid: { x: 4, y: 22, columns: 5, visibleRows: 7, cell: { width: 33, height: 33, gap: 2 } },
  frame: { x: 186, y: 22, width: 290, height: 244 },
  panel: { x: 193, y: 28, width: 276, bottom: 266 },
};

function bestFirst(items, itemRarities) {
  const rarities = Object.keys(itemRarities);
  const rankOf = ({ rarity }) => rarities.indexOf(rarity);
  return items.toSorted((first, second) => rankOf(second) - rankOf(first));
}

export class WikiItems extends Phaser.Scene {
  constructor() {
    super('WikiItems');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { rewards, revives } = this.registry.get('balance');
    const usable = pokedex.allItems().filter(({ effects }) => effects === undefined);
    const held = bestFirst(pokedex.allHeldItems(), rewards.itemRarities);
    const items = [...held, ...usable, ...pokedex.allBerries()];
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'items' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createPanel(this, LAYOUT.frame);
    const panel = createItemPanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart: pokedex.typeChart,
      itemChance: rewardChance(REWARD_KINDS.item, rewards),
      reviveChance: rewardChance(REWARD_KINDS.revive, rewards),
      reviveRatio: revives.healthRatio,
      itemRarities: rewards.itemRarities,
    });
    const grid = createItemGrid(this, {
      ...LAYOUT.grid,
      items: items.map((item) => ({
        textureKey: itemKeyFor(item.id),
        color: rarityColorOf(item),
        caption: NO_CAPTION,
      })),
      onPreview: (index) => panel.show(items[index]),
    });
    grid.focus(0);
    this.listenKeys(grid);
  }

  listenKeys(grid) {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => grid.move(0, -1),
      down: () => grid.move(0, 1),
      left: () => grid.move(-1, 0),
      right: () => grid.move(1, 0),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }
}
