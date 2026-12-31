import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { createBossPanel } from '../wiki/bossPanel.js';
import { createMoveList } from '../wiki/moveList.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  list: { x: 4, y: 20, width: 160 },
  panel: { x: 176, y: 20, width: 300, bottom: 268 },
};
const PANEL_MARGIN = 4;

function bossesByType(pokedex) {
  const bosses = [...pokedex.allBosses()]
    .sort(
      (first, second) =>
        Math.min(...first.floors) - Math.min(...second.floors) ||
        first.pokemonId - second.pokemonId,
    )
    .map((boss) => pokedex.getPokemon(boss.pokemonId));
  return (type) => bosses.filter((pokemon) => pokemon.types.includes(type));
}

export class WikiBosses extends Phaser.Scene {
  constructor() {
    super('WikiBosses');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { typeChart } = pokedex;
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'bosses' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createPanel(this, {
      x: LAYOUT.panel.x - PANEL_MARGIN,
      y: LAYOUT.panel.y - PANEL_MARGIN / 2,
      width: LAYOUT.panel.width + PANEL_MARGIN * 1.5,
      height: LAYOUT.panel.bottom - LAYOUT.panel.y + PANEL_MARGIN / 2,
    });
    const panel = createBossPanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart,
      attackForType: pokedex.attackForType,
      bossesOfType: bossesByType(pokedex),
    });
    const list = createMoveList(this, {
      ...LAYOUT.list,
      attacks: Object.keys(typeChart).map(pokedex.bossPatternsForType),
      typeChart,
      onSelect: (patternSet) => panel.show(patternSet),
    });
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => list.move(-1),
      down: () => list.move(1),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }
}
