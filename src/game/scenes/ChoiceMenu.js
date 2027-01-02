import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createChoiceColumns } from '../ui/choiceColumns.js';
import { CHOICE_MENU_SCENE } from '../ui/choiceMenu.js';
import { createTextFitter } from '../ui/fitText.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const PANEL = { minimumWidth: 230, padding: 8, titleHeight: 20, detailHeight: 52, margin: 4 };
const TOP_RIGHT = [1, 0];

export class ChoiceMenu extends Phaser.Scene {
  constructor() {
    super(CHOICE_MENU_SCENE);
  }

  init(data) {
    this.request = data;
    this.hasDetail = data.options.some(({ detail }) => detail);
    this.describe = null;
    this.closed = false;
  }

  create() {
    const { options, current } = this.request;
    const currentIndex = options.findIndex(({ value }) => value === current);
    addDim(this)
      .setInteractive()
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.cancel());
    this.columns = createChoiceColumns(this, {
      options,
      currentIndex,
      ...this.listLimits(),
      onFocus: (index) => this.describe?.(options[index].detail ?? ''),
      onPick: (index) => this.pick(index),
    });
    this.addFrame();
    this.columns.focus(Math.max(currentIndex, 0));
    this.listenKeys();
  }

  listLimits() {
    const detailHeight = this.hasDetail ? PANEL.detailHeight : 0;
    const frame = PANEL.titleHeight + detailHeight + PANEL.padding + PANEL.margin * 2;
    return {
      maxWidth: VIEW.width - (PANEL.padding + PANEL.margin) * 2,
      maxHeight: VIEW.height - frame,
    };
  }

  addFrame() {
    const { hasDetail } = this;
    const width = Math.max(PANEL.minimumWidth, this.columns.width);
    const listBottom = PANEL.titleHeight + this.columns.height;
    const area = addCenteredPanel(
      this,
      width + PANEL.padding * 2,
      listBottom + (hasDetail ? PANEL.detailHeight : 0) + PANEL.padding,
    );
    this.add.rectangle(area.x, area.y, area.width, area.height).setOrigin(0).setInteractive();
    const left = area.x + PANEL.padding;
    this.addTitle({ left, right: left + width, y: area.y + SPACING.tiny });
    this.columns.place(left, area.y + PANEL.titleHeight, width);
    if (hasDetail) this.addDetail({ left, top: area.y + listBottom + SPACING.small, width });
  }

  addDetail({ left, top, width }) {
    const detail = this.add.text(left, top, '', { ...TEXT_STYLES.muted, wordWrap: { width } });
    this.describe = createTextFitter(detail, { height: PANEL.detailHeight - SPACING.small });
  }

  addTitle({ left, right, y }) {
    this.add.text(left, y, this.request.title, TEXT_STYLES.accent);
    createButton(this, {
      x: right,
      y,
      origin: TOP_RIGHT,
      variant: BUTTON_VARIANTS.plain,
      label: this.registry.get('text').close,
      sound: SOUND_EVENTS.back,
      onPress: () => this.close(),
    });
  }

  listenKeys() {
    const stop = listenNavigation(this.input.keyboard, {
      up: () => this.columns.moveVertically(-1),
      down: () => this.columns.moveVertically(1),
      left: () => this.columns.moveSideways(-1),
      right: () => this.columns.moveSideways(1),
      confirm: () => this.pick(this.columns.focused()),
      back: () => this.cancel(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  pick(index) {
    if (this.closed) return;
    playSound(this, SOUND_EVENTS.select);
    this.close();
    this.request.onPick(this.request.options[index].value);
  }

  cancel() {
    playSound(this, SOUND_EVENTS.back);
    this.close();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.request.onClose();
    this.scene.stop();
  }
}
