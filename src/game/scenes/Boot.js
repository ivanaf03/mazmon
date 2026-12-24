import Phaser from 'phaser';

const TITLE = 'Mazmon';
const TITLE_STYLE = { fontSize: '32px', color: '#ffffff' };

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2, TITLE, TITLE_STYLE).setOrigin(0.5);
  }
}
