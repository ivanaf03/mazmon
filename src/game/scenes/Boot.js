import Phaser from 'phaser';
import { queueAttackArt, registerAttackArt } from '../assets/attackArt.js';
import { queueBerryTrees } from '../assets/berryTrees.js';
import { queueItems } from '../assets/items.js';
import { queueKitArt, registerKitAnimations } from '../assets/kitArt.js';
import { queueNestArt } from '../assets/nestArt.js';
import { queueRestArt, registerRestAnimations } from '../assets/restArt.js';
import { queueStones } from '../assets/stones.js';
import { queueMiniMachine } from '../capsule/capsuleAssets.js';
import { queueSceneryTiles } from '../rooms/sceneryTextures.js';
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
    const text = this.registry.get('text');
    showLoadingScreen(this, { ...text.loading, version: text.menu.version, logo: true });
    this.load.font(FONT.family, FONT.url);
    audio.queueEffects(this.load);
    queueMiniMachine(this.load);
    queueRestArt(this.load);
    queueNestArt(this.load);
    queueKitArt(this.load);
    queueAttackArt(this.load);
    const pokedex = this.registry.get('pokedex');
    queueStones(this.load, pokedex.allStones());
    queueItems(this.load, [...pokedex.allItems(), ...pokedex.allBerries()]);
    queueBerryTrees(this.load, pokedex.allBerries());
    const { tileSize } = this.registry.get('roomLayout');
    pokedex
      .poolEnvironments()
      .forEach(({ id }) => queueSceneryTiles(this.load, pokedex.getScenery(id), tileSize));
  }

  create() {
    registerRestAnimations(this.anims);
    registerAttackArt(this);
    registerKitAnimations(this);
    this.scene.start('Menu');
  }
}
