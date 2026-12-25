import Phaser from 'phaser';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { listenNavigation } from '../../platform/input.js';
import { PAUSE_SCENE } from '../run/pauseControl.js';
import { HUD_SCENE } from '../run/runFlow.js';
import { openConfirmDialog } from '../ui/confirmDialog.js';
import { createOptionList } from '../ui/optionList.js';
import { TEXT_STYLES } from '../ui/style.js';

const DIM = { color: 0x000000, alpha: 0.6 };
const TITLE_Y = 80;
const FIRST_OPTION_Y = 130;
const OPTION_SPACING = 20;

export class Pause extends Phaser.Scene {
  constructor() {
    super(PAUSE_SCENE);
  }

  init(data) {
    this.returnTo = data.returnTo;
    this.text = this.registry.get('text').pause;
    this.dialogOpen = false;
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, DIM.color, DIM.alpha).setOrigin(0);
    this.add.text(width / 2, TITLE_Y, this.text.title, TEXT_STYLES.title).setOrigin(0.5);
    this.list = createOptionList(this, {
      x: width / 2,
      y: FIRST_OPTION_Y,
      spacing: OPTION_SPACING,
      options: [
        { label: this.text.resume, onPress: () => this.resumeRun() },
        { label: this.text.settings, onPress: () => this.openSettings() },
        { label: this.text.abandon, onPress: () => this.confirmAbandon() },
      ],
    });
    const stopBack = listenNavigation(this.input.keyboard, {
      back: () => {
        if (!this.dialogOpen) this.resumeRun();
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopBack);
  }

  resumeRun() {
    this.scene.resume(this.returnTo);
    this.scene.resume(HUD_SCENE);
    this.scene.stop();
  }

  openSettings() {
    this.scene.launch('Settings', { returnTo: PAUSE_SCENE, overlay: true });
    this.scene.sleep();
  }

  confirmAbandon() {
    this.dialogOpen = true;
    this.list.setEnabled(false);
    openConfirmDialog(this, {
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
    this.registry.get('saves').remove(SAVE_KINDS.run);
    this.registry.get('audio').stopMusic();
    this.scene.stop(HUD_SCENE);
    this.scene.stop(this.returnTo);
    this.scene.start('Menu');
  }
}
