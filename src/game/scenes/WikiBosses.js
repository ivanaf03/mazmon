import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { createBossPanel } from '../wiki/bossPanel.js';
import { createMoveList } from '../wiki/moveList.js';
import { addWikiTabs } from '../wiki/tabs.js';

const LAYOUT = {
  tabs: { x: 4, y: 0, width: 472 },
  back: { x: 476, y: 0, origin: [1, 0] },
  list: { x: 4, y: 20, width: 160 },
  panel: { x: 176, y: 20, width: 300 },
};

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
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { typeChart } = pokedex;
    addWikiTabs(this, { ...LAYOUT.tabs, text, current: 'bosses' });
    addBackControl(this, {
      ...LAYOUT.back,
      label: text.back,
      onBack: () => this.scene.start('Menu'),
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
      attacks: Object.keys(typeChart).map(pokedex.bossPatternForType),
      typeChart,
      onSelect: (pattern) => panel.show(pattern),
    });
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => list.move(-1),
      down: () => list.move(1),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }
}
