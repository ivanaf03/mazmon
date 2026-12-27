import Phaser from 'phaser';
import { createRandom } from '../../core/random/rng.js';
import { listenAdvance } from '../cinematic/advance.js';
import { createFrame } from '../cinematic/frame.js';
import { createSlash } from '../cinematic/slash.js';
import { createSpeechBox } from '../cinematic/speechBox.js';
import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { createEffectKit } from '../effects/effectKit.js';
import { createLanternPerformer } from '../rest/lanternPerformer.js';
import { LIGHT_LOOKS } from '../rest/lightLooks.js';
import { REST_CINEMATIC_SCENE } from '../rest/restStop.js';
import { createTeamRow } from '../rest/teamRow.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { DURATIONS } from '../ui/theme.js';

const EFFECTS_CHANNEL = 'cinematic';
const FULL_PERCENT = 100;
const THREADS_RADIUS = 120;

export class RestCinematic extends Phaser.Scene {
  constructor() {
    super(REST_CINEMATIC_SCENE);
    this.fullScreen = true;
  }

  init({ light, before, after, onClose }) {
    this.light = light;
    this.look = LIGHT_LOOKS[light.id];
    this.members = { before, after };
    this.onClose = onClose;
    this.balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.audio = this.registry.get('audio');
    this.threads = null;
    this.isReady = false;
  }

  create() {
    const { color, stage } = this.look;
    const roll = createRandom(this.members.before[0].pokemonId).channel(EFFECTS_CHANNEL);
    this.frame = createFrame(this);
    this.frame.open();
    this.slash = createSlash(this, { color, pace: stage.pace, roll });
    this.lantern = createLanternPerformer(this, { light: this.light, look: this.look });
    this.team = createTeamRow(this, { ...this.members, text: this.text });
    this.effects = createEffectKit(this, { config: this.balance.effects, roll });
    this.speech = this.createSpeech();
    this.team.enter();
    this.lantern.enter(() => this.shine());
    listenAdvance(this, () => this.advance());
  }

  createSpeech() {
    const { rest, cinematic } = this.text;
    const { name, line } = rest.lights[this.light.id];
    const percent = formatPercent(this.light.healRatio * FULL_PERCENT, this.text);
    return createSpeechBox(this, {
      name: rest.lantern,
      moment: fillTemplate(rest.moment, { light: name, percent }),
      line,
      hint: cinematic.hint,
      perCharacterMs: this.balance.cinematic.perCharacterMs,
    });
  }

  shine() {
    const { color, sound, stage } = this.look;
    this.audio.play(sound);
    flashCamera(this, DURATIONS.medium);
    if (stage.shake > 0) shakeCamera(this, DURATIONS.medium, stage.shake);
    this.lantern.ignite();
    this.effects.reward(this.lantern.bulb, color);
    this.threads = this.effects.threads(this.lantern.bulb, {
      color,
      count: stage.threads,
      radius: THREADS_RADIUS,
      lifeMs: DURATIONS.slow,
    });
    this.team.heal(this.effects);
    this.speech.start();
    this.isReady = true;
  }

  advance() {
    if (!this.isReady) return;
    if (!this.speech.isComplete()) {
      this.speech.complete();
      return;
    }
    this.close();
  }

  close() {
    this.isReady = false;
    this.speech.close();
    this.threads.destroy();
    this.lantern.leave();
    this.team.leave();
    this.slash.close();
    this.frame.close();
    this.time.delayedCall(DURATIONS.medium, () => {
      this.scene.stop();
      this.onClose();
    });
  }
}
