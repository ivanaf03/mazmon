import Phaser from 'phaser';
import { createRandom } from '../../core/random/rng.js';
import { CINEMATIC_SCENE } from '../boss/cinematic/cinematics.js';
import { createPerformer } from '../boss/cinematic/performer.js';
import { STAGINGS } from '../boss/cinematic/stagings.js';
import { listenAdvance } from '../cinematic/advance.js';
import { createFrame } from '../cinematic/frame.js';
import { createSlash } from '../cinematic/slash.js';
import { createSpeechBox } from '../cinematic/speechBox.js';
import { createEffectKit } from '../effects/effectKit.js';
import { DURATIONS, FILLS } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';

const EFFECTS_CHANNEL = 'cinematic';

export class BossCinematic extends Phaser.Scene {
  constructor() {
    super(CINEMATIC_SCENE);
    this.fullScreen = true;
  }

  init({ nextAct, onFinish }) {
    this.nextAct = nextAct;
    this.onFinish = onFinish;
    this.balance = this.registry.get('balance');
    this.typeChart = this.registry.get('pokedex').typeChart;
    this.text = this.registry.get('text');
    this.audio = this.registry.get('audio');
    this.act = null;
  }

  create() {
    this.frame = createFrame(this);
    this.frame.open();
    this.playNext();
    listenAdvance(this, () => this.advance());
  }

  playNext() {
    const act = this.nextAct();
    if (act) this.play(act);
    else this.finish();
  }

  play({ pokemon, moment, title, line }) {
    const staging = STAGINGS[moment];
    const color = staging.color ?? typeFillOf(this.typeChart, pokemon.types[0]);
    const roll = createRandom(pokemon.id).channel(EFFECTS_CHANNEL);
    const slash = createSlash(this, { color, pace: staging.pace, roll });
    const performer = createPerformer(this, { pokemon, color });
    const effects = createEffectKit(this, { config: this.balance.effects, roll });
    const speech = createSpeechBox(this, {
      name: pokemon.name,
      moment: title ?? this.text.boss.cinematic.moments[moment],
      line,
      hint: this.text.cinematic.hint,
      perCharacterMs: this.balance.cinematic.perCharacterMs,
    });
    if (staging.startsDark) performer.darken(FILLS.silhouette);
    performer.loop(staging.entranceAction);
    const act = { slash, performer, speech, ambience: null, isReady: false };
    this.act = act;
    performer.enter(() => {
      this.audio.play(staging.sound);
      act.ambience = staging.perform({
        scene: this,
        performer,
        effects,
        color,
        visuals: this.balance.boss.visuals,
      });
      act.isReady = true;
      speech.start();
    });
  }

  advance() {
    if (!this.act?.isReady) return;
    const { speech } = this.act;
    if (!speech.isComplete()) {
      speech.complete();
      return;
    }
    this.closeAct();
    this.time.delayedCall(DURATIONS.medium, () => this.playNext());
  }

  closeAct() {
    const { slash, performer, speech, ambience } = this.act;
    this.act = null;
    speech.close();
    ambience?.destroy();
    performer.leave();
    slash.close();
  }

  finish() {
    this.frame.close();
    this.time.delayedCall(DURATIONS.medium, () => {
      this.scene.stop();
      this.onFinish();
    });
  }
}
