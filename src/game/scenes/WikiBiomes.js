import Phaser from 'phaser';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { createBiomeList } from '../wiki/biomeList.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const PANEL = { x: 3, y: 20, width: 474, height: 246 };
const LIST = { x: 8, y: 34, columnWidth: 226, rowHeight: 26 };

export class WikiBiomes extends Phaser.Scene {
  constructor() {
    super('WikiBiomes');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { previewPieces } = this.registry.get('roomLayout');
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'biomes' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    createPanel(this, PANEL);
    createBiomeList(this, { ...LIST, pokedex, text, previewPieces });
  }
}
