import Phaser from 'phaser';
import { has } from '../../core/run/collection.js';
import { evolutionTree } from '../../core/wiki/evolutionTree.js';
import { listenNavigation } from '../../platform/input.js';
import {
  loadPokemonSprites,
  releasePokemonSprite,
  textureKeyFor,
} from '../assets/pokemonSprites.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate } from '../ui/format.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { createEvolutionLine } from '../wiki/evolutionLine.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

export const WIKI_EVOLUTION_SCENE = 'WikiEvolution';
const LAYOUT = {
  title: { x: 8, y: 2 },
  panel: { x: 4, y: 20, width: 472, height: 230 },
  line: { x: 8, y: 26, width: 464, height: 218 },
  finalY: 190,
  helpY: 253,
};

export class WikiEvolution extends Phaser.Scene {
  constructor() {
    super(WIKI_EVOLUTION_SCENE);
  }

  init({ pokemonId }) {
    this.pokedex = this.registry.get('pokedex');
    this.pokemon = this.pokedex.getPokemon(pokemonId);
    const collection = this.registry.get('collection');
    this.isKnown = (pokemon) => has(collection, pokemon.id);
  }

  preload() {
    this.hidden = evolutionTree(this.pokemon, this.pokedex.getPokemon)
      .nodes.map(({ id }) => this.pokedex.getPokemon(id))
      .filter((pokemon) => !this.isKnown(pokemon));
    loadPokemonSprites(this, this.hidden, {
      typeChart: this.pokedex.typeChart,
      fallbackSize: this.registry.get('balance').actor.fallbackSpriteSize,
    });
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const { pokemon, pokedex } = this;
    const name = this.isKnown(pokemon) ? pokemon.name : text.wiki.unknown;
    const title = fillTemplate(text.wiki.evolution.title, { name });
    this.add.text(LAYOUT.title.x, LAYOUT.title.y, title, TEXT_STYLES.accent);
    createPanel(this, LAYOUT.panel);
    const portraits = createPortraitLoader(this, pokedex.typeChart);
    const line = createEvolutionLine(this, {
      pokemon,
      pokedex,
      portraits,
      area: LAYOUT.line,
      isKnown: this.isKnown,
      unknownName: text.wiki.unknown,
      captionOf: (types) =>
        types.map((type) => pokedex.typeChart[type].name).join(text.wiki.evolution.separator),
      onOpen: (target) => this.openPage(target.id),
    });
    this.addNotes(text, line);
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.wiki.evolution.back,
      onBack: () => this.openPage(pokemon.id),
    });
    this.listenKeys(line, portraits);
  }

  addNotes(text, line) {
    const centered = (y, content, style) =>
      this.add.text(VIEW.width / 2, y, content, style).setOrigin(0.5, 0);
    if (line.isSingle) centered(LAYOUT.finalY, text.wiki.evolution.none, TEXT_STYLES.body);
    centered(LAYOUT.helpY, text.wiki.evolution.help, TEXT_STYLES.muted);
  }

  listenKeys(line, portraits) {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      left: () => line.move(-1),
      up: () => line.move(-1),
      right: () => line.move(1),
      down: () => line.move(1),
      confirm: () => line.confirm(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      portraits.stop();
      this.hidden.forEach((pokemon) => releasePokemonSprite(this, textureKeyFor(pokemon.id)));
    });
  }

  openPage(pokemonId) {
    goTo(this, 'Wiki', { pokemonId });
  }
}
