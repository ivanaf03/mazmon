import Phaser from 'phaser';
import { queueBiomeTiles } from '../assets/biomeTiles.js';
import { addBackControl } from '../ui/backControl.js';
import { goTo } from '../ui/sceneTransition.js';
import { createBiomeList } from '../wiki/biomeList.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LIST = { x: 8, y: 34, columnWidth: 226, rowHeight: 26 };

export class WikiBiomes extends Phaser.Scene {
  constructor() {
    super('WikiBiomes');
  }

  preload() {
    const { tileSize } = this.registry.get('roomLayout');
    queueBiomeTiles(this, this.registry.get('pokedex').allEnvironments(), tileSize);
  }

  create() {
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { previewPieces } = this.registry.get('roomLayout');
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'biomes' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createBiomeList(this, { ...LIST, pokedex, text, previewPieces });
  }
}
