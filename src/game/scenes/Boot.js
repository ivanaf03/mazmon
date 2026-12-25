import Phaser from 'phaser';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { FONT } from '../ui/style.js';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const audio = this.registry.get('audio');
    this.load.font(FONT.family, FONT.url);
    audio.queueEffects(this.load);
    audio.queueMusic(this.load, MUSIC_TRACKS.menu);
  }

  create() {
    this.scene.start('Menu');
  }
}
