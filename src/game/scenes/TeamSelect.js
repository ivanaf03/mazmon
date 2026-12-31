import Phaser from 'phaser';
import { leaderSources } from '../../core/run/starters.js';
import { addToCollection } from '../run/collectionStore.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate } from '../ui/format.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { BROWSER_LAYOUT, createPokemonBrowser } from '../wiki/pokemonBrowser.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  title: { x: 8, y: 2 },
  start: { x: 376, y: 260, width: 120 },
};
const BROWSER = { ...BROWSER_LAYOUT, detail: { ...BROWSER_LAYOUT.detail, height: 198 } };
const ALWAYS_KNOWN = () => true;

export class TeamSelect extends Phaser.Scene {
  constructor() {
    super('TeamSelect');
  }

  init(data) {
    this.seed = data?.seed ?? null;
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const sources = leaderSources(this.registry.get('collection'), pokedex.getPokemon);
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, text.select.title, TEXT_STYLES.accent);
    this.browser = createPokemonBrowser(this, {
      layout: BROWSER,
      text,
      pokedex,
      balance: this.registry.get('balance'),
      entries: [...sources.keys()],
      noteOf: (leader) => {
        const source = sources.get(leader);
        if (source === leader) return '';
        return fillTemplate(text.select.unlockedBy, { name: source.name });
      },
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
    addToCollection(this.registry, this.registry.get('saves'), pokemon.id);
    goTo(this, 'Dungeon', { run: null, starterId: pokemon.id, seed: this.seed });
  }
}
