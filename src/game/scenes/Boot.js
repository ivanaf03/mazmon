import Phaser from 'phaser';
import { FONT } from '../ui/style.js';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.load.font(FONT.family, FONT.url);
  }

  create() {
    this.scene.start('Menu');
  }
}
