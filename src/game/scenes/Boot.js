import Phaser from 'phaser';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { queueStones } from '../assets/stones.js';
import { queueMiniMachine } from '../capsule/capsuleAssets.js';
import { showLoadingScreen } from '../ui/loadingScreen.js';
import { FONT, LOGO } from '../ui/theme.js';

export class Boot extends Phaser.Scene {
  constructor() {
    super({
      key: 'Boot',
      pack: { files: [{ type: 'image', key: LOGO.key, url: LOGO.url }] },
    });
  }

  preload() {
    const audio = this.registry.get('audio');
    showLoadingScreen(this, { ...this.registry.get('text').loading, logo: true });
    this.load.font(FONT.family, FONT.url);
    audio.queueEffects(this.load);
    audio.queueMusic(this.load, MUSIC_TRACKS.menu);
    queueMiniMachine(this.load);
    queueStones(this.load, this.registry.get('pokedex').allStones());
  }

  create() {
    this.scene.start('Menu');
  }
}
