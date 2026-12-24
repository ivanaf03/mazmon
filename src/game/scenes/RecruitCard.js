import Phaser from 'phaser';
import { has } from '../../core/run/collection.js';
import { isFull } from '../../core/run/team.js';
import { listenNavigation, listenSlotKeys } from '../../platform/input.js';
import { createCardView } from '../recruit/cardView.js';
import { createReplaceView } from '../recruit/replaceView.js';
import { RECRUIT_CARD_SCENE } from '../run/recruiting.js';

const DIM = { color: 0x000000, alpha: 0.6 };
const OPEN_MS = 280;
const OPEN_EASE = 'Back.easeOut';

export class RecruitCard extends Phaser.Scene {
  constructor() {
    super(RECRUIT_CARD_SCENE);
  }

  init(data) {
    this.request = data;
    this.pokedex = this.registry.get('pokedex');
    this.balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.pokemon = this.pokedex.getPokemon(data.pokemonId);
    this.view = null;
    this.closed = false;
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, DIM.color, DIM.alpha).setOrigin(0);
    this.showCard();
    this.listenKeys();
  }

  listenKeys() {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      left: () => this.view.move(-1),
      right: () => this.view.move(1),
      confirm: () => this.view.confirm(),
      back: () => this.goBack(),
    });
    const stopSlots = listenSlotKeys(this.input.keyboard, (index) => this.view.pick?.(index));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      stopSlots();
    });
  }

  replaceView(view) {
    this.view?.container.destroy();
    this.view = view;
  }

  openAnimated(container) {
    container.setScale(0, 1);
    this.tweens.add({ targets: container, scaleX: 1, duration: OPEN_MS, ease: OPEN_EASE });
  }

  showCard() {
    const { pokemon, text } = this;
    const view = createCardView(this, {
      pokemon,
      health: this.request.newcomerHealth,
      owned: has(this.registry.get('collection'), pokemon.id),
      rarityColor: this.balance.recruit.entrance[pokemon.rarity].color,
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
      newcomer: { pokemon: this.pokemon, health: this.request.newcomerHealth },
      members: this.request.team.members.map((member) => ({
        pokemon: this.pokedex.getPokemon(member.pokemonId),
        health: member.health,
      })),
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
