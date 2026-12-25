import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { createMoveList } from '../wiki/moveList.js';
import { createMovePanel } from '../wiki/movePanel.js';
import { addWikiTabs } from '../wiki/tabs.js';

const LAYOUT = {
  tabs: { x: 4, y: 0, width: 472 },
  back: { x: 476, y: 0, origin: [1, 0] },
  list: { x: 4, y: 20, width: 160 },
  panel: { x: 176, y: 20, width: 300, bottom: 268 },
};

export class WikiMoves extends Phaser.Scene {
  constructor() {
    super('WikiMoves');
  }

  create() {
    const text = this.registry.get('text');
    const { typeChart, attackForType } = this.registry.get('pokedex');
    const { combat } = this.registry.get('balance');
    addWikiTabs(this, { ...LAYOUT.tabs, text, current: 'moves' });
    addBackControl(this, {
      ...LAYOUT.back,
      label: text.back,
      onBack: () => this.scene.start('Menu'),
    });
    const panel = createMovePanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart,
      singleTypeCooldownMultiplier: combat.singleTypeCooldownMultiplier,
    });
    const list = createMoveList(this, {
      ...LAYOUT.list,
      attacks: Object.keys(typeChart).map(attackForType),
      typeChart,
      onSelect: (attack) => panel.show(attack),
    });
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => list.move(-1),
      down: () => list.move(1),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }
}
