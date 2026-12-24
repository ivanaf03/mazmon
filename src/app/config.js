import Phaser from 'phaser';
import { balance } from '../content/balance.js';
import { pokedex } from '../content/registry.js';
import { text } from '../content/text.js';
import { createCollection } from '../core/run/collection.js';
import { Boot } from '../game/scenes/Boot.js';
import { Dungeon } from '../game/scenes/Dungeon.js';
import { Menu } from '../game/scenes/Menu.js';
import { Wiki } from '../game/scenes/Wiki.js';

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
    scene: [Boot, Menu, Wiki, Dungeon],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('balance', balance);
        game.registry.set('pokedex', pokedex);
        game.registry.set('text', text);
        game.registry.set('collection', createCollection(balance.collection.starterIds));
      },
    },
  };
}
