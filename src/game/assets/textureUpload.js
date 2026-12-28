import Phaser from 'phaser';

export function uploadTexturesOnce(game) {
  if (game.renderer.type === Phaser.WEBGL) game.config.antialias = true;
}
