import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { BAG_SCENE } from '../run/bagControl.js';
import { PAUSE_SCENE } from '../run/pauseControl.js';
import { HUD_SCENE } from '../run/hudReport.js';
import { openDialog } from '../ui/kit/dialog.js';
import { createList } from '../ui/kit/list.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const PANEL = { width: 200, height: 152 };
const OPTION = { width: 160, spacing: 22 };
const TITLE_OFFSET = 18;
const OPTIONS_OFFSET = 54;
const BAG_OPTION = 1;

export class Pause extends Phaser.Scene {
  constructor() {
    super(PAUSE_SCENE);
  }

  init(data) {
    this.returnTo = data.returnTo;
    this.onAbandon = data.onAbandon;
    this.bagAccess = data.bagAccess;
    this.text = this.registry.get('text').pause;
    this.dialogOpen = false;
  }

  create() {
    addDim(this);
    const area = addCenteredPanel(this, PANEL.width, PANEL.height);
    const centerX = VIEW.width / 2;
    this.add
      .text(centerX, area.y + TITLE_OFFSET + SPACING.small, this.text.title, TEXT_STYLES.title)
      .setOrigin(0.5);
    this.list = createList(this, {
      x: centerX,
      y: area.y + OPTIONS_OFFSET,
      spacing: OPTION.spacing,
      width: OPTION.width,
      options: [
        { label: this.text.resume, onPress: () => this.resumeRun() },
        { label: this.text.bag, disabled: !this.bagAccess, onPress: () => this.openBag() },
        { label: this.text.settings, onPress: () => this.openSettings() },
        { label: this.text.abandon, onPress: () => this.confirmAbandon() },
      ],
    });
    const stopBack = listenNavigation(this.input.keyboard, {
      back: () => {
        if (this.dialogOpen) return;
        playSound(this, SOUND_EVENTS.back);
        this.resumeRun();
      },
    });
    const refreshBagKey = () => this.list.setLabel(BAG_OPTION, this.text.bag);
    this.events.on(Phaser.Scenes.Events.WAKE, refreshBagKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopBack();
      this.events.off(Phaser.Scenes.Events.WAKE, refreshBagKey);
    });
  }

  resumeRun() {
    this.scene.resume(this.returnTo);
    this.scene.resume(HUD_SCENE);
    this.scene.stop();
  }

  openBag() {
    this.scene.launch(BAG_SCENE, {
      access: this.bagAccess,
      onClose: () => this.scene.wake(),
    });
    this.scene.sleep();
  }

  openSettings() {
    this.scene.launch('Settings', { returnTo: PAUSE_SCENE, overlay: true });
    this.scene.sleep();
  }

  confirmAbandon() {
    this.dialogOpen = true;
    this.list.setEnabled(false);
    openDialog(this, {
      message: this.text.abandonQuestion,
      confirmLabel: this.text.abandonConfirm,
      cancelLabel: this.text.cancel,
      onConfirm: () => this.abandon(),
      onCancel: () => {
        this.dialogOpen = false;
        this.list.setEnabled(true);
      },
    });
  }

  abandon() {
    this.onAbandon?.();
    this.registry.get('audio').stopMusic();
    this.scene.stop(HUD_SCENE);
    this.scene.stop(this.returnTo);
    this.scene.start('Menu');
  }
}
