import Phaser from 'phaser';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { recruitedIds } from '../../core/run/collection.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/button.js';
import { TEXT_STYLES } from '../ui/style.js';
import { createDetailPanel } from '../wiki/detailPanel.js';
import { createWikiGrid } from '../wiki/grid.js';

const LAYOUT = {
  title: { x: 4, y: 0 },
  back: { x: 476, y: 0, origin: [1, 0] },
  grid: { x: 4, y: 24, columns: 6, rows: 5, cellSize: 44 },
  detail: { x: 276, y: 24, width: 200, height: 218 },
  start: { x: 376, y: 256 },
};
const ALWAYS_KNOWN = () => true;

export class TeamSelect extends Phaser.Scene {
  constructor() {
    super('TeamSelect');
  }

  init() {
    const balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.pokedex = this.registry.get('pokedex');
    this.chances = createChanceTable(this.pokedex.allPokemon(), balance.recruit.rarityWeights);
    this.choices = recruitedIds(this.registry.get('collection'))
      .sort((first, second) => first - second)
      .map((id) => this.pokedex.getPokemon(id));
    this.loadOptions = {
      typeChart: this.pokedex.typeChart,
      fallbackSize: balance.actor.fallbackSpriteSize,
    };
    this.selected = null;
  }

  create() {
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, this.text.select.title, TEXT_STYLES.body);
    addBackControl(this, {
      ...LAYOUT.back,
      label: this.text.back,
      onBack: () => this.scene.start('Menu'),
    });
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
      emptyMessage: '',
      onSelect: (pokemon) => this.select(pokemon),
    });
    createButton(this, {
      ...LAYOUT.start,
      label: this.text.select.start,
      onPress: () => this.start(),
    });
    this.grid.setEntries(this.choices);
    this.listenInput();
  }

  listenInput() {
    const { columns } = LAYOUT.grid;
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => this.grid.moveSelection(-columns),
      down: () => this.grid.moveSelection(columns),
      left: () => this.grid.moveSelection(-1),
      right: () => this.grid.moveSelection(1),
      confirm: () => this.start(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.portraits.stop();
      this.detail.release();
    });
  }

  select(pokemon) {
    this.selected = pokemon;
    if (pokemon) this.detail.show(pokemon);
  }

  start() {
    if (!this.selected) return;
    this.scene.start('Dungeon', { run: null, starterId: this.selected.id });
  }
}
