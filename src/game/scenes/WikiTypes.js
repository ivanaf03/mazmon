import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { createTypeMatrix } from '../wiki/typeMatrix.js';
import { createTypePanel } from '../wiki/typePanel.js';

const LAYOUT = {
  tabs: { x: 4, y: 0, width: 472 },
  back: { x: 476, y: 0, origin: [1, 0] },
  matrix: { x: 4, y: 18 },
  panel: { x: 288, y: 20, width: 188, bottom: 268 },
};

export class WikiTypes extends Phaser.Scene {
  constructor() {
    super('WikiTypes');
  }

  create() {
    const text = this.registry.get('text');
    const { typeChart } = this.registry.get('pokedex');
    const { typeMultipliers } = this.registry.get('balance');
    addWikiTabs(this, { ...LAYOUT.tabs, text, current: 'types' });
    addBackControl(this, {
      ...LAYOUT.back,
      label: text.back,
      onBack: () => this.scene.start('Menu'),
    });
    const panel = createTypePanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart,
      multipliers: typeMultipliers,
    });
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
