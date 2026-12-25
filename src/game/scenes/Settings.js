import Phaser from 'phaser';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { listenNavigation } from '../../platform/input.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { createBar } from '../ui/kit/bar.js';
import { createList } from '../ui/kit/list.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { goTo } from '../ui/sceneTransition.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const PANEL = { width: 300, height: 240 };
const LAYOUT = { titleOffset: 18, firstRowOffset: 48, rowSpacing: 24, rowWidth: 220 };
const VOLUME_BAR = { width: 48, height: 4, offsetX: 52 };
const VOLUME_KEYS = ['musicVolume', 'effectsVolume'];
const SWITCH_KEYS = ['screenShake', 'flashes', 'reducedEffects', 'largerText', 'highContrast'];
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
    const centerX = VIEW.width / 2;
    if (this.overlay) addDim(this, FILLS.dim.strongAlpha);
    const area = addCenteredPanel(this, PANEL.width, PANEL.height);
    this.add
      .text(centerX, area.y + LAYOUT.titleOffset, this.text.title, TEXT_STYLES.title)
      .setOrigin(0.5);
    this.add
      .text(centerX, VIEW.height - SPACING.small, this.text.help, TEXT_STYLES.muted)
      .setOrigin(0.5, 1);
    const keys = [...VOLUME_KEYS, ...SWITCH_KEYS];
    const firstRowY = area.y + LAYOUT.firstRowOffset;
    this.list = createList(this, {
      x: centerX,
      y: firstRowY,
      spacing: LAYOUT.rowSpacing,
      width: LAYOUT.rowWidth,
      options: keys.map((key, index) => this.optionFor(key, index)),
    });
    this.volumeBars = Object.fromEntries(
      VOLUME_KEYS.map((key, index) =>
        this.addVolumeBar(key, firstRowY + index * LAYOUT.rowSpacing),
      ),
    );
    const stopBack = listenNavigation(this.input.keyboard, { back: () => this.close() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopBack);
  }

  addVolumeBar(key, rowY) {
    const bar = createBar(this, {
      x: VIEW.width / 2 + VOLUME_BAR.offsetX,
      y: rowY - VOLUME_BAR.height / 2,
      width: VOLUME_BAR.width,
      height: VOLUME_BAR.height,
    });
    bar.setValue(this.settings[key]);
    return [key, bar];
  }

  get settings() {
    return this.registry.get('settings');
  }

  optionFor(key, index) {
    const isVolume = VOLUME_KEYS.includes(key);
    const change = (direction) => {
      this.applySetting(key, isVolume ? this.nextVolume(key, direction) : !this.settings[key]);
      this.list.setLabel(index, this.labelFor(key));
      this.volumeBars?.[key]?.setValue(this.settings[key], { animate: true });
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
    goTo(this, this.returnTo);
  }
}
