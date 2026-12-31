import Phaser from 'phaser';
import { createRandom } from '../../core/random/rng.js';
import { listenNavigation } from '../../platform/input.js';
import { loadPokemonSprites } from '../assets/pokemonSprites.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { flashCamera } from '../effects/cameraEffects.js';
import { createEffectKit } from '../effects/effectKit.js';
import { createEvolutionStage } from '../evolution/evolutionStage.js';
import { fillTemplate } from '../ui/format.js';
import { addWall } from '../ui/kit/backdrop.js';
import { addDim } from '../ui/kit/overlay.js';
import { DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';
import { VIEW } from '../ui/viewport.js';

const EFFECTS_CHANNEL = 'evolution';
const BEAT_MS = DURATIONS.slow;
const HELP_OFFSET_Y = 14;

export class Evolution extends Phaser.Scene {
  constructor() {
    super('Evolution');
  }

  init(data) {
    this.request = data;
    this.pokedex = this.registry.get('pokedex');
    this.balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.audio = this.registry.get('audio');
    this.timers = [];
    this.finished = false;
  }

  preload() {
    const { fromId, toId } = this.request;
    loadPokemonSprites(this, [fromId, toId].map(this.pokedex.getPokemon), {
      typeChart: this.pokedex.typeChart,
      fallbackSize: this.balance.actor.fallbackSpriteSize,
    });
  }

  create() {
    const { fromId, toId, stoneType } = this.request;
    this.request.commit();
    this.target = this.pokedex.getPokemon(toId);
    const curtain = [addDim(this, FILLS.dim.curtainAlpha), addWall(this, FILLS.cellarDusk)];
    this.tweens.add({ targets: curtain, alpha: { from: 0, to: 1 }, duration: BEAT_MS });
    this.stage = createEvolutionStage(this, {
      fromId,
      toId,
      stoneType,
      color: typeFillOf(this.pokedex.typeChart, stoneType),
      effects: createEffectKit(this, {
        config: this.balance.effects,
        roll: createRandom(toId).channel(EFFECTS_CHANNEL),
      }),
    });
    this.help = this.add
      .text(
        VIEW.width / 2,
        VIEW.height - HELP_OFFSET_Y,
        this.text.evolution.skip,
        TEXT_STYLES.muted,
      )
      .setOrigin(0.5);
    this.playBeats();
    this.listenKeys();
  }

  playBeats() {
    const { stage, audio } = this;
    const pulse = () => {
      audio.play(SOUND_EVENTS.evolutionPulse);
      stage.pulse();
    };
    const beats = [
      () => {
        audio.play(SOUND_EVENTS.evolutionStart);
        stage.showStone();
      },
      stage.openStone,
      stage.weaveThreads,
      pulse,
      pulse,
      () => {
        stage.transform();
        pulse();
      },
      () => this.finish(),
    ];
    this.timers = beats.map((beat, index) => this.time.delayedCall(BEAT_MS * (index + 1), beat));
  }

  listenKeys() {
    const advance = () => (this.finished ? this.leave() : this.finish());
    const stopNavigation = listenNavigation(this.input.keyboard, {
      confirm: advance,
      back: advance,
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, advance);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.input.off(Phaser.Input.Events.POINTER_UP, advance);
    });
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.timers.forEach((timer) => timer.remove());
    this.stage.reveal();
    this.stage.showName(fillTemplate(this.text.evolution.done, { name: this.target.name }));
    this.audio.play(SOUND_EVENTS.evolutionDone);
    flashCamera(this, DURATIONS.medium);
    this.help.setText(this.text.evolution.continue);
  }

  leave() {
    const { scene, data } = this.request.onDone;
    this.scene.start(scene, data);
  }
}
