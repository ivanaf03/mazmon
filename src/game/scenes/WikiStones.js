import Phaser from 'phaser';
import { REWARD_KINDS, rewardChance } from '../../core/dungeon/rewards.js';
import { has } from '../../core/run/collection.js';
import { stoneTypesFor } from '../../core/run/evolve.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { stoneKeyFor } from '../assets/stones.js';
import { addBackControl } from '../ui/backControl.js';
import { createItemGrid } from '../ui/itemGrid.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { createStonePanel } from '../wiki/stonePanel.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  grid: { x: 4, y: 22, columns: 3, cell: { width: 56, height: 39, gap: 2 } },
  frame: { x: 182, y: 22, width: 294, height: 244 },
  panel: { x: 189, y: 28, width: 280 },
};

export class WikiStones extends Phaser.Scene {
  constructor() {
    super('WikiStones');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { typeChart } = pokedex;
    const stones = Object.keys(typeChart).map(pokedex.stoneForType);
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'stones' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createPanel(this, LAYOUT.frame);
    const portraits = createPortraitLoader(this, typeChart);
    const panel = createStonePanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart,
      portraits,
      chance: rewardChance(REWARD_KINDS.stone, this.registry.get('balance').rewards),
      usersOf: (type) => this.knownUsersOf(type),
    });
    const grid = createItemGrid(this, {
      ...LAYOUT.grid,
      items: stones.map(({ type }) => ({
        textureKey: stoneKeyFor(type),
        caption: typeChart[type].name,
      })),
      onPreview: (index) => panel.show(stones[index]),
    });
    grid.focus(0);
    this.listenKeys(grid, portraits);
  }

  knownUsersOf(type) {
    const collection = this.registry.get('collection');
    return this.registry
      .get('pokedex')
      .allPokemon()
      .filter((pokemon) => has(collection, pokemon.id) && stoneTypesFor(pokemon).includes(type));
  }

  listenKeys(grid, portraits) {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => grid.move(0, -1),
      down: () => grid.move(0, 1),
      left: () => grid.move(-1, 0),
      right: () => grid.move(1, 0),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      portraits.stop();
    });
  }
}
