import Phaser from 'phaser';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { listenNavigation } from '../../platform/input.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { createOptionList } from '../ui/optionList.js';
import { TEXT_STYLES } from '../ui/style.js';

const DIM = { color: 0x000000, alpha: 0.8 };
const LAYOUT = { titleY: 50, firstRowY: 100, rowSpacing: 22, helpMargin: 4 };
const VOLUME_KEYS = ['musicVolume', 'effectsVolume'];
const SWITCH_KEYS = ['screenShake', 'flashes'];
const FULL_PERCENT = 100;
const PERCENT_PRECISION = 100;

export class Settings extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  init(data) {
    this.returnTo = data.returnTo;
    this.overlay = data.overlay ?? false;
    this.allText = this.registry.get('text');
    this.text = this.allText.settings;
    this.step = this.registry.get('balance').settings.volumeStep;
  }

  create() {
    const { width, height } = this.scale;
    if (this.overlay) this.add.rectangle(0, 0, width, height, DIM.color, DIM.alpha).setOrigin(0);
    this.add.text(width / 2, LAYOUT.titleY, this.text.title, TEXT_STYLES.title).setOrigin(0.5);
    this.add
      .text(width / 2, height - LAYOUT.helpMargin, this.text.help, TEXT_STYLES.muted)
      .setOrigin(0.5, 1);
    const keys = [...VOLUME_KEYS, ...SWITCH_KEYS];
    this.list = createOptionList(this, {
      x: width / 2,
      y: LAYOUT.firstRowY,
      spacing: LAYOUT.rowSpacing,
      options: keys.map((key, index) => this.optionFor(key, index)),
    });
    const stopBack = listenNavigation(this.input.keyboard, { back: () => this.close() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopBack);
  }

  get settings() {
    return this.registry.get('settings');
  }

  optionFor(key, index) {
    const isVolume = VOLUME_KEYS.includes(key);
    const change = (direction) => {
      this.applySetting(key, isVolume ? this.nextVolume(key, direction) : !this.settings[key]);
      this.list.setLabel(index, this.labelFor(key));
    };
    return {
      label: this.labelFor(key),
      onChange: change,
      onPress: isVolume ? undefined : () => change(0),
    };
  }

  nextVolume(key, direction) {
    const raw = Phaser.Math.Clamp(this.settings[key] + direction * this.step, 0, 1);
    return Math.round(raw * PERCENT_PRECISION) / PERCENT_PRECISION;
  }

  labelFor(key) {
    const value = this.settings[key];
    const shown = VOLUME_KEYS.includes(key)
      ? formatPercent(value * FULL_PERCENT, this.allText)
      : this.text[value ? 'on' : 'off'];
    return fillTemplate(this.text.row, { label: this.text[key], value: shown });
  }

  applySetting(key, value) {
    const settings = { ...this.settings, [key]: value };
    const audio = this.registry.get('audio');
    this.registry.set('settings', settings);
    this.registry.get('saves').save(SAVE_KINDS.settings, settings);
    audio.setVolumes(settings);
    if (key === 'effectsVolume') audio.play(SOUND_EVENTS.hit);
  }

  close() {
    if (this.overlay) {
      this.scene.wake(this.returnTo);
      this.scene.stop();
      return;
    }
    this.scene.start(this.returnTo);
  }
}
