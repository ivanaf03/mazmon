import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';
import { createTypeMatrix } from '../wiki/typeMatrix.js';
import { createTypePanel } from '../wiki/typePanel.js';

const LAYOUT = {
  matrix: { x: 4, y: 18 },
  matrixPanel: { x: 2, y: 18, width: 280, height: 250 },
  panel: { x: 288, y: 20, width: 188, bottom: 268 },
};
const PANEL_MARGIN = 4;
const PANEL_BOTTOM = 268;

export class WikiTypes extends Phaser.Scene {
  constructor() {
    super('WikiTypes');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const { typeChart } = this.registry.get('pokedex');
    const { typeMultipliers } = this.registry.get('balance');
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'types' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createPanel(this, {
      x: LAYOUT.panel.x - PANEL_MARGIN,
      y: LAYOUT.panel.y - PANEL_MARGIN / 2,
      width: LAYOUT.panel.width + PANEL_MARGIN * 1.5,
      height: PANEL_BOTTOM - LAYOUT.panel.y + PANEL_MARGIN / 2,
    });
    const panel = createTypePanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart,
      multipliers: typeMultipliers,
    });
    createPanel(this, LAYOUT.matrixPanel);
    const matrix = createTypeMatrix(this, {
      ...LAYOUT.matrix,
      typeChart,
      legendText: text.wiki.types.legend,
      onSelect: (selection) => panel.show(selection),
    });
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => matrix.move(-1, 0),
      down: () => matrix.move(1, 0),
      left: () => matrix.move(0, -1),
      right: () => matrix.move(0, 1),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }
}
