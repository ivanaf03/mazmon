import Phaser from 'phaser';
import { addBackControl } from '../ui/backControl.js';
import { biomeTextureKey, createBiomeList } from '../wiki/biomeList.js';
import { addWikiTabs } from '../wiki/tabs.js';

const ASSETS_ROOT = 'assets/';
const TILE_SIZE = 16;
const LAYOUT = {
  tabs: { x: 4, y: 0, width: 472 },
  back: { x: 476, y: 0, origin: [1, 0] },
  list: { x: 8, y: 34, columnWidth: 226, rowHeight: 26 },
};

export class WikiBiomes extends Phaser.Scene {
  constructor() {
    super('WikiBiomes');
  }

  preload() {
    for (const environment of this.registry.get('pokedex').allEnvironments()) {
      const key = biomeTextureKey(environment);
      if (this.textures.exists(key)) continue;
      this.load.spritesheet(key, `${ASSETS_ROOT}${environment.tileset}`, {
        frameWidth: TILE_SIZE,
        frameHeight: TILE_SIZE,
      });
    }
  }

  create() {
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { previewPieces } = this.registry.get('roomLayout');
    addWikiTabs(this, { ...LAYOUT.tabs, text, current: 'biomes' });
    addBackControl(this, {
      ...LAYOUT.back,
      label: text.back,
      onBack: () => this.scene.start('Menu'),
    });
    createBiomeList(this, { ...LAYOUT.list, pokedex, text, previewPieces });
  }
}
