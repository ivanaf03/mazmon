import Phaser from 'phaser';
import { has } from '../../core/run/collection.js';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { goTo } from '../ui/sceneTransition.js';
import { BROWSER_LAYOUT, createPokemonBrowser } from '../wiki/pokemonBrowser.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';
import { WIKI_EVOLUTION_SCENE } from './WikiEvolution.js';

const WIKI_BROWSER_LAYOUT = {
  ...BROWSER_LAYOUT,
  detail: { ...BROWSER_LAYOUT.detail, height: 216 },
};

export class Wiki extends Phaser.Scene {
  constructor() {
    super('Wiki');
  }

  init(data) {
    this.pokemonId = data?.pokemonId ?? null;
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const collection = this.registry.get('collection');
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'pokemon' });
    const balance = this.registry.get('balance');
    const isKnown = (pokemon) => has(collection, pokemon.id);
    const openEvolution = (pokemon) => goTo(this, WIKI_EVOLUTION_SCENE, { pokemonId: pokemon.id });
    const browser = createPokemonBrowser(this, {
      text,
      pokedex,
      balance,
      maxLevel: balance.experience.maxLevel,
      initialId: this.pokemonId,
      onConfirm: openEvolution,
      onEvolution: openEvolution,
      entries: pokedex.allPokemon().filter((pokemon) => !pokemon.isExclusive || isKnown(pokemon)),
      isKnown,
      layout: WIKI_BROWSER_LAYOUT,
    });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => {
        if (!browser.leaveFilters()) goTo(this, 'Menu');
      },
    });
  }
}
