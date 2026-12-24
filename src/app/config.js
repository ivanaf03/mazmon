import Phaser from 'phaser';
import { Boot } from '../game/scenes/Boot.js';

const GAME_WIDTH = 480;
const GAME_HEIGHT = 270;
const CONTAINER_ID = 'game';

export function createGameConfig() {
  return {
    type: Phaser.AUTO,
    parent: CONTAINER_ID,
    backgroundColor: '#000000',
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      min: { width: GAME_WIDTH, height: GAME_HEIGHT },
      snap: { width: GAME_WIDTH, height: GAME_HEIGHT },
    },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 } },
    },
    scene: [Boot],
  };
}
