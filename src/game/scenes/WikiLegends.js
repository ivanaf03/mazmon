import Phaser from 'phaser';
import { has } from '../../core/run/collection.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate } from '../ui/format.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createWikiGrid } from '../wiki/grid.js';
import { createLegendPanel } from '../wiki/legendPanel.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  grid: { x: 4, y: 22, columns: 6, rows: 1, cellSize: 44 },
  name: { x: 280, y: 26 },
  count: { x: 280, y: 46 },
  frame: { x: 4, y: 72, width: 472, height: 194 },
  panel: { x: 11, y: 77, width: 458, height: 186 },
};

export class WikiLegends extends Phaser.Scene {
  constructor() {
    super('WikiLegends');
  }

  create() {
    addPage(this);
    this.pokedex = this.registry.get('pokedex');
    const text = this.registry.get('text');
    const collection = this.registry.get('collection');
    const legends = this.pokedex.legendPokemon();
    const isKnown = ({ id }) => has(collection, id);
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'legends' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createPanel(this, LAYOUT.frame);
    const count = { known: legends.filter(isKnown).length, total: legends.length };
    const { x, y } = LAYOUT.count;
    this.add.text(x, y, fillTemplate(text.wiki.legends.count, count), TEXT_STYLES.muted);
    const panel = this.createPanel(text);
    const portraits = createPortraitLoader(this, this.pokedex.typeChart);
    const grid = createWikiGrid(this, {
      ...LAYOUT.grid,
      portraits,
      isKnown,
      hiddenLabelOf: () => text.wiki.legends.hidden,
      emptyMessage: text.wiki.noResults,
      onSelect: (pokemon) => (isKnown(pokemon) ? panel.show(pokemon) : panel.hide()),
    });
    grid.setEntries(legends);
    this.listenKeys(grid, { panel, portraits });
  }

  createPanel(text) {
    const { typeChart, getLegend } = this.pokedex;
    const { fallbackSpriteSize } = this.registry.get('balance').actor;
    return createLegendPanel(this, {
      ...LAYOUT.panel,
      nameSpot: LAYOUT.name,
      text,
      typeChart,
      legendOf: getLegend,
      loadOptions: { typeChart, fallbackSize: fallbackSpriteSize },
    });
  }

  listenKeys(grid, { panel, portraits }) {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      left: () => grid.moveSelection(-1),
      right: () => grid.moveSelection(1),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      portraits.stop();
      panel.release();
    });
  }
}
