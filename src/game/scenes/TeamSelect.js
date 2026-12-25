import Phaser from 'phaser';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { recruitedIds } from '../../core/run/collection.js';
import { DEFAULT_FILTERS, queryWiki } from '../../core/wiki/query.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/button.js';
import { TEXT_STYLES } from '../ui/style.js';
import { createDetailPanel } from '../wiki/detailPanel.js';
import { createFilterBar } from '../wiki/filterBar.js';
import { createWikiGrid } from '../wiki/grid.js';

const LAYOUT = {
  title: { x: 4, y: 0 },
  back: { x: 476, y: 0, origin: [1, 0] },
  filterBar: { x: 4, y: 18 },
  grid: { x: 4, y: 48, columns: 6, rows: 5, cellSize: 44 },
  detail: { x: 276, y: 48, width: 200, height: 194 },
  start: { x: 376, y: 256 },
};
const ALWAYS_KNOWN = () => true;

export class TeamSelect extends Phaser.Scene {
  constructor() {
    super('TeamSelect');
  }

  init(data) {
    const balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.pokedex = this.registry.get('pokedex');
    this.seed = data?.seed ?? null;
    this.rarities = Object.keys(balance.recruit.rarityWeights);
    this.chances = createChanceTable(this.pokedex.allPokemon(), balance.recruit.rarityWeights);
    this.choices = recruitedIds(this.registry.get('collection')).map((id) =>
      this.pokedex.getPokemon(id),
    );
    this.loadOptions = {
      typeChart: this.pokedex.typeChart,
      fallbackSize: balance.actor.fallbackSpriteSize,
    };
    this.selected = null;
  }

  create() {
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, this.text.select.title, TEXT_STYLES.body);
    addBackControl(this, { ...LAYOUT.back, label: this.text.back, onBack: () => this.goBack() });
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.detail = createDetailPanel(this, {
      ...LAYOUT.detail,
      text: this.text,
      typeChart: this.pokedex.typeChart,
      chances: this.chances,
      isKnown: ALWAYS_KNOWN,
      loadOptions: this.loadOptions,
    });
    this.grid = createWikiGrid(this, {
      ...LAYOUT.grid,
      portraits: this.portraits,
      isKnown: ALWAYS_KNOWN,
      emptyMessage: this.text.wiki.noResults,
      onSelect: (pokemon) => this.select(pokemon),
    });
    this.filterBar = createFilterBar(this, {
      ...LAYOUT.filterBar,
      text: this.text,
      typeChart: this.pokedex.typeChart,
      rarities: this.rarities,
      onChange: (filters) => this.applyFilters(filters),
    });
    createButton(this, {
      ...LAYOUT.start,
      label: this.text.select.start,
      onPress: () => this.start(),
    });
    this.applyFilters(DEFAULT_FILTERS);
    this.listenInput();
  }

  applyFilters(filters) {
    const results = queryWiki(this.choices, filters, ALWAYS_KNOWN);
    this.filterBar.showCount(results.length);
    this.grid.setEntries(results);
  }

  listenInput() {
    const { columns } = LAYOUT.grid;
    const whileBrowsing = (action) => () => {
      if (!this.filterBar.isTyping()) action();
    };
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: whileBrowsing(() => this.grid.moveSelection(-columns)),
      down: whileBrowsing(() => this.grid.moveSelection(columns)),
      left: whileBrowsing(() => this.grid.moveSelection(-1)),
      right: whileBrowsing(() => this.grid.moveSelection(1)),
      confirm: whileBrowsing(() => this.start()),
    });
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

  select(pokemon) {
    this.selected = pokemon;
    if (pokemon) this.detail.show(pokemon);
    else this.detail.clear();
  }

  goBack() {
    if (this.filterBar.isTyping()) {
      this.filterBar.blur();
      return;
    }
    this.scene.start('Menu');
  }

  start() {
    if (!this.selected) return;
    this.scene.start('Dungeon', { run: null, starterId: this.selected.id, seed: this.seed });
  }
}
