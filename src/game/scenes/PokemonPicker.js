import Phaser from 'phaser';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createPokemonBrowser } from '../wiki/pokemonBrowser.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';
import { TEST_SETUP_KEY } from '../testRoom/setupOptions.js';

const LAYOUT = {
  title: { x: 8, y: 2 },
  pick: { x: 376, y: 258, width: 120 },
  pickBesideNone: { x: 427, y: 258, width: 98 },
  none: { x: 325, y: 258, width: 98 },
};
const SETUP_SCENE = 'TestSetup';
const ALWAYS_KNOWN = () => true;

export class PokemonPicker extends Phaser.Scene {
  constructor() {
    super('PokemonPicker');
  }

  init(data) {
    this.request = data;
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, this.request.title, TEXT_STYLES.accent);
    const browser = createPokemonBrowser(this, {
      text,
      pokedex,
      balance: this.registry.get('balance'),
      entries: this.request.pokemonIds.map((id) => pokedex.getPokemon(id)),
      isKnown: ALWAYS_KNOWN,
      searchFirst: true,
      initialId: this.request.currentId,
      onConfirm: (pokemon) => this.choose(pokemon.id),
    });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.testRoom.backToSetup,
      onBack: () => this.leave(),
    });
    this.addButtons(text.testRoom, browser);
  }

  addButtons(text, browser) {
    const { allowNone } = this.request;
    createButton(this, {
      ...(allowNone ? LAYOUT.pickBesideNone : LAYOUT.pick),
      label: text.pick,
      onPress: () => {
        if (browser.selected()) this.choose(browser.selected().id);
      },
    });
    if (!allowNone) return;
    createButton(this, {
      ...LAYOUT.none,
      label: text.pickNone,
      onPress: () => this.choose(null),
    });
  }

  choose(pokemonId) {
    const setup = this.registry.get(TEST_SETUP_KEY);
    this.registry.set(TEST_SETUP_KEY, { ...setup, [this.request.setupKey]: pokemonId });
    this.leave();
  }

  leave() {
    goTo(this, SETUP_SCENE, { rowIndex: this.request.rowIndex });
  }
}
