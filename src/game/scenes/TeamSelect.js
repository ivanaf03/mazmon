import Phaser from 'phaser';
import { recruitedIds } from '../../core/run/collection.js';
import { canStartRun } from '../../core/run/starters.js';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createPokemonBrowser } from '../wiki/pokemonBrowser.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  title: { x: 8, y: 2 },
  start: { x: 376, y: 258, width: 120 },
};
const ALWAYS_KNOWN = () => true;

export class TeamSelect extends Phaser.Scene {
  constructor() {
    super('TeamSelect');
  }

  init(data) {
    this.seed = data?.seed ?? null;
  }

  create() {
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, text.select.title, TEXT_STYLES.accent);
    this.browser = createPokemonBrowser(this, {
      text,
      pokedex,
      balance: this.registry.get('balance'),
      entries: recruitedIds(this.registry.get('collection'))
        .map((id) => pokedex.getPokemon(id))
        .filter(canStartRun),
      isKnown: ALWAYS_KNOWN,
      onConfirm: (pokemon) => this.start(pokemon),
    });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => {
        if (!this.browser.leaveFilters()) goTo(this, 'Menu');
      },
    });
    createButton(this, {
      ...LAYOUT.start,
      label: text.select.start,
      onPress: () => this.start(this.browser.selected()),
    });
  }

  start(pokemon) {
    if (!pokemon) return;
    goTo(this, 'Dungeon', { run: null, starterId: pokemon.id, seed: this.seed });
  }
}
