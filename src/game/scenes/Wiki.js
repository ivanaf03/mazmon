import Phaser from 'phaser';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { has } from '../../core/run/collection.js';
import { DEFAULT_FILTERS, queryWiki } from '../../core/wiki/query.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { addBackControl } from '../ui/backControl.js';
import { createDetailPanel } from '../wiki/detailPanel.js';
import { createFilterBar } from '../wiki/filterBar.js';
import { createWikiGrid } from '../wiki/grid.js';
import { addWikiTabs } from '../wiki/tabs.js';

const LAYOUT = {
  tabs: { x: 4, y: 0, width: 472 },
  filterBar: { x: 4, y: 18 },
  back: { x: 476, y: 0, origin: [1, 0] },
  grid: { x: 4, y: 48, columns: 6, rows: 5, cellSize: 44 },
  detail: { x: 276, y: 48, width: 200, height: 218 },
};

export class Wiki extends Phaser.Scene {
  constructor() {
    super('Wiki');
  }

  init() {
    const balance = this.registry.get('balance');
    const collection = this.registry.get('collection');
    this.text = this.registry.get('text');
    this.pokedex = this.registry.get('pokedex');
    this.rarities = Object.keys(balance.recruit.rarityWeights);
    this.chances = createChanceTable(this.pokedex.allPokemon(), balance.recruit.rarityWeights);
    this.isKnown = (pokemon) => has(collection, pokemon.id);
    this.loadOptions = {
      typeChart: this.pokedex.typeChart,
      fallbackSize: balance.actor.fallbackSpriteSize,
    };
  }

  create() {
    addWikiTabs(this, { ...LAYOUT.tabs, text: this.text, current: 'pokemon' });
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.detail = createDetailPanel(this, {
      ...LAYOUT.detail,
      text: this.text,
      typeChart: this.pokedex.typeChart,
      chances: this.chances,
      isKnown: this.isKnown,
      loadOptions: this.loadOptions,
    });
    this.grid = createWikiGrid(this, {
      ...LAYOUT.grid,
      portraits: this.portraits,
      isKnown: this.isKnown,
      emptyMessage: this.text.wiki.noResults,
      onSelect: (pokemon) => this.showDetail(pokemon),
    });
    this.filterBar = createFilterBar(this, {
      ...LAYOUT.filterBar,
      text: this.text,
      typeChart: this.pokedex.typeChart,
      rarities: this.rarities,
      onChange: (filters) => this.applyFilters(filters),
    });
    this.applyFilters(DEFAULT_FILTERS);
    this.listenInput();
  }

  applyFilters(filters) {
    const results = queryWiki(this.pokedex.allPokemon(), filters, this.isKnown);
    this.filterBar.showCount(results.length);
    this.grid.setEntries(results);
  }

  showDetail(pokemon) {
    if (pokemon) this.detail.show(pokemon);
    else this.detail.clear();
  }

  listenInput() {
    const { columns } = LAYOUT.grid;
    const whileBrowsing = (delta) => () => {
      if (!this.filterBar.isTyping()) this.grid.moveSelection(delta);
    };
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: whileBrowsing(-columns),
      down: whileBrowsing(columns),
      left: whileBrowsing(-1),
      right: whileBrowsing(1),
    });
    addBackControl(this, { ...LAYOUT.back, label: this.text.back, onBack: () => this.goBack() });
    const onWheel = (pointer, currentlyOver, deltaX, deltaY) =>
      this.grid.scrollBy(Math.sign(deltaY));
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, onWheel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.input.off(Phaser.Input.Events.POINTER_WHEEL, onWheel);
      this.filterBar.stop();
      this.portraits.stop();
      this.detail.release();
    });
  }

  goBack() {
    if (this.filterBar.isTyping()) {
      this.filterBar.blur();
      return;
    }
    this.scene.start('Menu');
  }
}
