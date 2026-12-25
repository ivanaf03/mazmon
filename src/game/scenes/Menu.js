import Phaser from 'phaser';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { openConfirmDialog } from '../ui/confirmDialog.js';
import { fillTemplate } from '../ui/format.js';
import { createOptionList } from '../ui/optionList.js';
import { watchStorageWarning } from '../ui/storageWarning.js';
import { TEXT_STYLES } from '../ui/style.js';

const TITLE_Y = 56;
const SUMMARY_Y = 88;
const FIRST_OPTION_Y = 118;
const OPTION_SPACING = 20;

export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  init() {
    this.text = this.registry.get('text');
    this.audio = this.registry.get('audio');
    this.pokedex = this.registry.get('pokedex');
    const saved = this.registry.get('saves').load(SAVE_KINDS.run);
    this.savedSession = saved ? this.registry.get('floorPlanner').resume(saved) : null;
  }

  preload() {
    this.audio.queueMusic(this.load, MUSIC_TRACKS.menu);
  }

  create() {
    const text = this.text.menu;
    const centerX = this.scale.width / 2;
    this.add.text(centerX, TITLE_Y, text.title, TEXT_STYLES.title).setOrigin(0.5);
    if (this.savedSession)
      this.add
        .text(centerX, SUMMARY_Y, this.summaryOf(this.savedSession.run), TEXT_STYLES.muted)
        .setOrigin(0.5);
    this.list = createOptionList(this, {
      x: centerX,
      y: FIRST_OPTION_Y,
      spacing: OPTION_SPACING,
      options: this.options(text),
    });
    this.audio.playMusic(MUSIC_TRACKS.menu);
    watchStorageWarning(this, this.text.storageUnavailable);
  }

  options(text) {
    const devTools = this.registry.get('devTools');
    return [
      ...(this.savedSession
        ? [{ label: text.continue, onPress: () => this.scene.start('Dungeon', this.savedSession) }]
        : []),
      { label: text.newRun, onPress: () => this.newRun() },
      { label: text.wiki, onPress: () => this.scene.start('Wiki') },
      { label: text.settings, onPress: () => this.scene.start('Settings', { returnTo: 'Menu' }) },
      { label: text.credits, onPress: () => this.scene.start('Credits') },
      ...(devTools ? [{ label: text.testRoom, onPress: () => this.scene.start('TestSetup') }] : []),
    ];
  }

  summaryOf(run) {
    const names = run.team.members.map((member) => this.pokedex.getPokemon(member.pokemonId).name);
    return fillTemplate(this.text.menu.savedRun, {
      floor: fillTemplate(this.text.run.floor, { floor: run.floor }),
      team: names.join(this.text.listSeparator),
    });
  }

  newRun() {
    const startNew = () => this.scene.start('TeamSelect', {});
    if (!this.savedSession) {
      startNew();
      return;
    }
    const text = this.text.menu;
    this.list.setEnabled(false);
    openConfirmDialog(this, {
      message: text.overwrite,
      confirmLabel: text.overwriteConfirm,
      cancelLabel: text.cancel,
      onConfirm: startNew,
      onCancel: () => this.list.setEnabled(true),
    });
  }
}
