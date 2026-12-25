import Phaser from 'phaser';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createPokemonBrowser } from '../wiki/pokemonBrowser.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';
import { TEST_SETUP_KEY } from '../testRoom/setupOptions.js';

const LAYOUT = {
  title: { x: 8, y: 2 },
  pick: { x: 376, y: 258, width: 120 },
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
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, this.request.title, TEXT_STYLES.accent);
    const browser = createPokemonBrowser(this, {
      text,
      pokedex,
      balance: this.registry.get('balance'),
      entries: pokedex.allPokemon(),
      isKnown: ALWAYS_KNOWN,
      searchFirst: true,
      initialId: this.request.currentId,
      onConfirm: (pokemon) => this.choose(pokemon),
    });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.testRoom.backToSetup,
      onBack: () => goTo(this, SETUP_SCENE),
    });
    createButton(this, {
      ...LAYOUT.pick,
      label: text.testRoom.pick,
      onPress: () => this.choose(browser.selected()),
    });
  }

  choose(pokemon) {
    if (!pokemon) return;
    const setup = this.registry.get(TEST_SETUP_KEY);
    this.registry.set(TEST_SETUP_KEY, { ...setup, [this.request.setupKey]: pokemon.id });
    goTo(this, SETUP_SCENE);
  }
}
