import Phaser from 'phaser';
import {
  DEFAULT_KEYS,
  MOVE_ACTIONS,
  SLOT_ACTIONS,
  TOOL_ACTIONS,
  rebind,
} from '../../core/controls/keyBindings.js';
import { keyNameOf, listenNavigation } from '../../platform/input.js';
import { applyKeys, currentKeys } from '../../platform/keyBindings.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { addPanelBackControl } from '../ui/backControl.js';
import { fillTemplate } from '../ui/format.js';
import { keyLabel } from '../ui/keyText.js';
import { addBackdrop } from '../ui/kit/backdrop.js';
import { createForm } from '../ui/kit/form.js';
import { CONTROLS } from '../ui/kit/formControls.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { changeSettings } from '../ui/settingsStore.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

export const CONTROLS_SCENE = 'Controls';
const PANEL = { width: 420, height: 236 };
const FORM = { insetX: 10, gap: 12, offsetY: 40, rowHeight: 21, labelWidth: 100 };
const TITLE_OFFSET = 18;
const TAB_KEY = 'TAB';

export class Controls extends Phaser.Scene {
  constructor() {
    super(CONTROLS_SCENE);
  }

  init(data) {
    this.returnTo = data.returnTo;
    this.overlay = data.overlay ?? false;
    this.allText = this.registry.get('text');
    this.text = this.allText.controls;
    this.audio = this.registry.get('audio');
    this.waiting = null;
    this.forms = [];
  }

  create() {
    const centerX = VIEW.width / 2;
    if (this.overlay) addDim(this, FILLS.dim.strongAlpha);
    else addBackdrop(this);
    const area = addCenteredPanel(this, PANEL.width, PANEL.height);
    this.add
      .text(centerX, area.y + TITLE_OFFSET, this.text.title, TEXT_STYLES.title)
      .setOrigin(0.5);
    this.message = this.add
      .text(centerX, area.y + area.height - SPACING.tiny, this.text.help, TEXT_STYLES.muted)
      .setOrigin(0.5, 1);
    this.forms = [
      this.createColumn(area, 0, [...MOVE_ACTIONS, ...TOOL_ACTIONS].map(this.keyRow, this)),
      this.createColumn(area, 1, [...SLOT_ACTIONS.map(this.keyRow, this), this.resetRow()]),
    ];
    this.column = 0;
    this.forms[this.column].focus(0);
    addPanelBackControl(this, area, {
      label: this.text.back,
      onBack: () => this.goBack(),
    });
    this.listenKeys();
  }

  createColumn(area, column, definitions) {
    const width = (area.width - FORM.insetX * 2 - FORM.gap) / 2;
    return createForm(this, {
      x: area.x + FORM.insetX + column * (width + FORM.gap),
      y: area.y + FORM.offsetY,
      width,
      rowHeight: FORM.rowHeight,
      labelWidth: FORM.labelWidth,
      definitions,
      onFocus: () => this.enterColumn(column),
    });
  }

  keyRow(action) {
    const isWaiting = () => this.waiting === action;
    return {
      control: CONTROLS.button,
      label: this.text.actions[action],
      open: () => this.waitFor(action),
      isActive: isWaiting,
      describe: () => (isWaiting() ? this.text.waiting : this.labelOf(currentKeys()[action])),
    };
  }

  resetRow() {
    return {
      control: CONTROLS.button,
      label: this.text.reset,
      open: () => this.reset(),
      isActive: () => false,
      describe: () => this.text.resetLabel,
    };
  }

  labelOf(key) {
    return this.text.longKeyNames[key] ?? keyLabel(this.allText.keyNames, key);
  }

  listenKeys() {
    const whenIdle = (action) => () => {
      if (this.waiting === null) action();
    };
    this.input.keyboard.addCapture(TAB_KEY);
    this.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event) =>
      this.capture(event),
    );
    const stop = listenNavigation(this.input.keyboard, {
      up: whenIdle(() => this.moveFocus(-1)),
      down: whenIdle(() => this.moveFocus(1)),
      left: whenIdle(() => this.changeColumn()),
      right: whenIdle(() => this.changeColumn()),
      confirm: whenIdle(() => this.forms[this.column].press()),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  enterColumn(column) {
    this.column = column;
    this.forms.forEach((form, index) => {
      if (index !== column) form.focus(null);
    });
  }

  moveFocus(step) {
    const form = this.forms[this.column];
    form.focus(Phaser.Math.Wrap(form.focused() + step, 0, form.size));
  }

  changeColumn() {
    const row = this.forms[this.column].focused();
    const next = this.forms[1 - this.column];
    next.focus(Math.min(row, next.size - 1));
  }

  say(message, color = COLORS.muted) {
    this.message.setText(message).setColor(color);
    this.forms.forEach((form) => form.refresh());
  }

  waitFor(action) {
    this.waiting = action;
    const name = this.text.actions[action];
    this.say(fillTemplate(this.text.press, { action: name }), COLORS.highlight);
  }

  capture(event) {
    if (this.waiting === null || event.repeat) return;
    const action = this.waiting;
    const before = currentKeys()[action];
    const { keys, isAllowed, swapped } = rebind(currentKeys(), action, keyNameOf(event));
    if (!isAllowed) {
      this.say(this.text.refused, COLORS.danger);
      return;
    }
    this.waiting = null;
    this.store(keys);
    this.say(
      fillTemplate(swapped === null ? this.text.changed : this.text.swapped, {
        action: this.text.actions[action],
        key: this.labelOf(keys[action]),
        other: this.text.actions[swapped],
        otherKey: this.labelOf(before),
      }),
      COLORS.success,
    );
  }

  store(keys) {
    applyKeys(keys);
    changeSettings(this.registry, { keys });
    this.audio.play(SOUND_EVENTS.itemFound);
  }

  reset() {
    this.waiting = null;
    this.store(DEFAULT_KEYS);
    this.say(this.text.restored, COLORS.success);
  }

  goBack() {
    if (this.waiting !== null) {
      this.waiting = null;
      this.say(this.text.help);
      return;
    }
    this.scene.wake(this.returnTo);
    this.scene.stop();
  }
}
