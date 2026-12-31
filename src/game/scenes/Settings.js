import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { addPanelBackControl } from '../ui/backControl.js';
import { openChoiceMenu } from '../ui/choiceMenu.js';
import { CURSOR_IDS } from '../ui/cursorGeometry.js';
import { formatPercent } from '../ui/format.js';
import { addBackdrop } from '../ui/kit/backdrop.js';
import { createForm } from '../ui/kit/form.js';
import { CONTROLS } from '../ui/kit/formControls.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { changeSettings } from '../ui/settingsStore.js';
import { goTo } from '../ui/sceneTransition.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { CONTROLS_SCENE } from './Controls.js';

const PANEL = { width: 372, height: 250 };
const FORM = { insetX: 12, offsetY: 42, rowHeight: 21, labelWidth: 162 };
const TITLE_OFFSET = 18;
const EFFECTS_KEY = 'effectsVolume';
const VOLUME_KEYS = ['musicVolume', EFFECTS_KEY];
const SWITCH_KEYS = ['screenShake', 'flashes', 'reducedEffects', 'largerText', 'highContrast'];
const CURSOR_KEY = 'cursor';
const FULL_PERCENT = 100;

export class Settings extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  init(data) {
    this.returnTo = data.returnTo;
    this.overlay = data.overlay ?? false;
    this.allText = this.registry.get('text');
    this.text = this.allText.settings;
    this.audio = this.registry.get('audio');
    this.step = this.registry.get('balance').settings.volumeStep * FULL_PERCENT;
  }

  create() {
    const centerX = VIEW.width / 2;
    if (this.overlay) addDim(this, FILLS.dim.strongAlpha);
    else addBackdrop(this);
    const area = addCenteredPanel(this, PANEL.width, PANEL.height);
    this.add
      .text(centerX, area.y + TITLE_OFFSET, this.text.title, TEXT_STYLES.title)
      .setOrigin(0.5);
    this.add
      .text(centerX, area.y + area.height - SPACING.small, this.text.help, TEXT_STYLES.muted)
      .setOrigin(0.5, 1);
    this.form = createForm(this, {
      x: area.x + FORM.insetX,
      y: area.y + FORM.offsetY,
      width: area.width - FORM.insetX * 2,
      rowHeight: FORM.rowHeight,
      labelWidth: FORM.labelWidth,
      definitions: [
        ...VOLUME_KEYS.map((key) => this.volumeRow(key)),
        ...SWITCH_KEYS.map((key) => this.switchRow(key)),
        this.cursorRow(),
        this.controlsRow(),
      ],
    });
    this.form.focus(0);
    addPanelBackControl(this, area, {
      label: this.text.back,
      onBack: () => this.close(),
    });
    this.listenKeys();
  }

  listenKeys() {
    const stop = listenNavigation(this.input.keyboard, {
      up: () => this.moveFocus(-1),
      down: () => this.moveFocus(1),
      left: () => this.form.change(-1),
      right: () => this.form.change(1),
      confirm: () => this.form.press(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  moveFocus(step) {
    this.form.focus(Phaser.Math.Wrap(this.form.focused() + step, 0, this.form.size));
  }

  get settings() {
    return this.registry.get('settings');
  }

  volumeRow(key) {
    const percent = () => Math.round(this.settings[key] * FULL_PERCENT);
    return {
      control: CONTROLS.range,
      label: this.text[key],
      minimum: 0,
      maximum: FULL_PERCENT,
      step: this.step,
      get: percent,
      set: (value) => this.applySetting(key, value / FULL_PERCENT),
      describe: () => formatPercent(percent(), this.allText),
      onSettle: key === EFFECTS_KEY ? () => this.audio.play(SOUND_EVENTS.hit) : undefined,
    };
  }

  switchRow(key) {
    return {
      control: CONTROLS.toggle,
      label: this.text[key],
      labels: this.text,
      isOn: () => this.settings[key],
      toggle: () => this.applySetting(key, !this.settings[key]),
    };
  }

  cursorRow() {
    const pick = (id) => this.applySetting(CURSOR_KEY, id);
    const current = () => this.settings[CURSOR_KEY];
    return {
      control: CONTROLS.select,
      label: this.text.cursor,
      open: () =>
        openChoiceMenu(this, {
          title: this.text.cursor,
          options: CURSOR_IDS.map((id) => ({ value: id, label: this.text.cursors[id] })),
          current: current(),
          onPick: pick,
        }),
      change: (step) =>
        pick(
          CURSOR_IDS[Phaser.Math.Wrap(CURSOR_IDS.indexOf(current()) + step, 0, CURSOR_IDS.length)],
        ),
      describe: () => this.text.cursors[current()],
    };
  }

  controlsRow() {
    return {
      control: CONTROLS.button,
      label: this.text.controls,
      open: () => this.openControls(),
      isActive: () => false,
      describe: () => this.text.openControls,
    };
  }

  openControls() {
    this.scene.launch(CONTROLS_SCENE, { returnTo: this.scene.key, overlay: this.overlay });
    this.scene.sleep();
  }

  applySetting(key, value) {
    this.audio.setVolumes(changeSettings(this.registry, { [key]: value }));
    this.form.refresh();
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
