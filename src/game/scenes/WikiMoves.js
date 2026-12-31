import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { createMoveList } from '../wiki/moveList.js';
import { createMovePanel } from '../wiki/movePanel.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  list: { x: 4, y: 20, width: 160 },
  panel: { x: 176, y: 20, width: 300, bottom: 268 },
};
const PANEL_MARGIN = 4;
const PANEL_BOTTOM = 268;

export class WikiMoves extends Phaser.Scene {
  constructor() {
    super('WikiMoves');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const { typeChart, attackForType } = this.registry.get('pokedex');
    const { combat } = this.registry.get('balance');
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'moves' });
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
    const panel = createMovePanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart,
      tileSize: this.registry.get('roomLayout').tileSize,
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
