import Phaser from 'phaser';
import { statsAt } from '../../core/combat/stats.js';
import { createHeldLookup } from '../../core/run/heldItems.js';
import { has } from '../../core/run/collection.js';
import { usableStoneFor } from '../../core/run/evolve.js';
import { leaderUnlockedBy } from '../../core/run/starters.js';
import { isFull } from '../../core/run/team.js';
import { listenNavigation, slotHandlers } from '../../platform/input.js';
import { isTouching } from '../../platform/touchMode.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createCardView } from '../recruit/cardView.js';
import { createReplaceView } from '../recruit/replaceView.js';
import { RECRUIT_CARD_SCENE } from '../run/recruitDesk.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { addDim } from '../ui/kit/overlay.js';
import { DURATIONS, RARITY_COLORS, SPACING } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const OPEN_EASE = 'Back.easeOut';
const TOP_RIGHT = [1, 0];

export class RecruitCard extends Phaser.Scene {
  constructor() {
    super(RECRUIT_CARD_SCENE);
  }

  init(data) {
    this.request = data;
    this.pokedex = this.registry.get('pokedex');
    this.balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.held = createHeldLookup(this.pokedex, this.balance.formulas);
    this.pokemon = this.pokedex.getPokemon(data.pokemonId);
    this.view = null;
    this.closed = false;
  }

  create() {
    addDim(this);
    if (isTouching()) this.addCloseButton();
    this.showCard();
    this.listenKeys();
  }

  addCloseButton() {
    createButton(this, {
      x: VIEW.width - SPACING.small,
      y: 0,
      origin: TOP_RIGHT,
      variant: BUTTON_VARIANTS.plain,
      label: this.text.close,
      sound: SOUND_EVENTS.back,
      onPress: () => this.goBack(),
    });
  }

  listenKeys() {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      left: () => this.view.move(-1),
      right: () => this.view.move(1),
      confirm: () => this.view.confirm(),
      back: () => {
        playSound(this, SOUND_EVENTS.back);
        this.goBack();
      },
      ...slotHandlers((index) => this.view.pick?.(index)),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  replaceView(view) {
    this.view?.container.destroy();
    this.view = view;
  }

  openAnimated(container) {
    container.setScale(0, 1);
    this.tweens.add({
      targets: container,
      scaleX: 1,
      duration: DURATIONS.cardOpen,
      ease: OPEN_EASE,
    });
  }

  entryOf(member) {
    const pokemon = this.pokedex.getPokemon(member.pokemonId);
    return {
      pokemon,
      member,
      stats: statsAt(this.held.boostedPokemonOf(member), member.level, this.balance.formulas),
      stoneType: usableStoneFor(member, pokemon, {
        bag: this.request.bag,
        effects: this.held.effectsOf(member),
      }),
    };
  }

  showCard() {
    const { pokemon, text } = this;
    const collection = this.registry.get('collection');
    const view = createCardView(this, {
      entry: this.entryOf(this.request.newcomer),
      owned: has(collection, pokemon.id),
      unlockedLeader: leaderUnlockedBy(pokemon, collection, this.pokedex.getPokemon),
      rarityColor: RARITY_COLORS[pokemon.rarity],
      attackNames: pokemon.types.map((type) => this.pokedex.attackForType(type).name),
      typeChart: this.pokedex.typeChart,
      text,
      choices: [
        { label: text.recruit.recruit, onPress: () => this.recruit() },
        { label: text.recruit.leave, onPress: () => this.close({ recruit: false }) },
      ],
    });
    this.replaceView({ ...view, mode: 'card' });
    this.openAnimated(view.container);
  }

  showReplace() {
    const pick = (index) => this.close({ recruit: true, replaceIndex: index });
    const view = createReplaceView(this, {
      newcomer: this.entryOf(this.request.newcomer),
      members: this.request.team.members.map((member) => this.entryOf(member)),
      typeChart: this.pokedex.typeChart,
      text: this.text,
      onPick: pick,
    });
    this.replaceView({ ...view, mode: 'replace', pick });
    this.openAnimated(view.container);
  }

  recruit() {
    if (isFull(this.request.team, this.balance.team.maxSize)) {
      this.showReplace();
      return;
    }
    this.close({ recruit: true, replaceIndex: null });
  }

  goBack() {
    if (this.view.mode === 'replace') {
      this.showCard();
      return;
    }
    this.close(null);
  }

  close(decision) {
    if (this.closed) return;
    this.closed = true;
    this.request.onClose(decision);
    this.scene.resume(this.request.returnTo);
    this.scene.stop();
  }
}
