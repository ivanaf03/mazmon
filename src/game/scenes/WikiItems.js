import Phaser from 'phaser';
import { REWARD_KINDS, rewardChance } from '../../core/dungeon/rewards.js';
import { ALL_GROUPS, filterSections } from '../../core/wiki/itemQuery.js';
import { listenNavigation } from '../../platform/input.js';
import { createItemShelf } from '../bag/itemShelf.js';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { createItemFilters } from '../wiki/itemFilters.js';
import { createItemPanel } from '../wiki/itemPanel.js';
import { groupOptions, itemSections } from '../wiki/itemSections.js';
import { addWikiTabs } from '../wiki/tabs.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const LAYOUT = {
  filters: { x: 4, y: 22, width: 182 },
  shelfFrame: { x: 2, y: 54, width: 186, height: 212 },
  shelf: { x: 8, y: 60, columns: 5, height: 200 },
  empty: { x: 10, y: 60, width: 170 },
  frame: { x: 190, y: 22, width: 286, height: 244 },
  panel: { x: 197, y: 26, width: 272, bottom: 266 },
};
const ARROW_PREFIX = 'Arrow';
const SPACE = ' ';

function isArrow(event) {
  return event?.key?.startsWith(ARROW_PREFIX) ?? false;
}

export class WikiItems extends Phaser.Scene {
  constructor() {
    super('WikiItems');
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const pokedex = this.registry.get('pokedex');
    const { rewards } = this.registry.get('balance');
    this.sections = itemSections({ pokedex, text, itemRarities: rewards.itemRarities });
    this.shelf = null;
    addWikiTabs(this, { ...WIKI_LAYOUT.tabs, text, current: 'items' });
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => {
        if (!this.leaveFilters()) goTo(this, 'Menu');
      },
    });
    createPanel(this, LAYOUT.shelfFrame);
    createPanel(this, LAYOUT.frame);
    this.panel = this.createPanel(text, pokedex);
    this.empty = this.add
      .text(LAYOUT.empty.x, LAYOUT.empty.y, text.wiki.items.noResults, {
        ...TEXT_STYLES.muted,
        wordWrap: { width: LAYOUT.empty.width },
      })
      .setVisible(false);
    this.filters = createItemFilters(this, {
      ...LAYOUT.filters,
      text,
      groups: groupOptions(this.sections, text),
      onChange: (filters) => this.showShelf(filters),
    });
    this.showShelf({ group: ALL_GROUPS, search: '' });
    this.listenKeys();
  }

  createPanel(text, pokedex) {
    const { rewards, revives } = this.registry.get('balance');
    return createItemPanel(this, {
      ...LAYOUT.panel,
      text,
      typeChart: pokedex.typeChart,
      itemChance: rewardChance(REWARD_KINDS.item, rewards),
      reviveChance: rewardChance(REWARD_KINDS.revive, rewards),
      reviveRatio: revives.healthRatio,
      itemRarities: rewards.itemRarities,
    });
  }

  showShelf(filters) {
    this.shelf?.destroy();
    const sections = filterSections(this.sections, filters);
    const isEmpty = sections.length === 0;
    this.empty.setVisible(isEmpty);
    this.shelf = isEmpty
      ? null
      : createItemShelf(this, {
          ...LAYOUT.shelf,
          sections,
          onFocus: (item) => this.panel.show(item),
          onPreview: (item) => this.panel.show(item),
        });
    if (isEmpty) this.panel.clear();
    else this.shelf.focus(0);
  }

  leaveFilters() {
    if (!this.filters.isTyping() && !this.filters.hasFocus()) return false;
    this.filters.leave();
    return true;
  }

  navigate(stepX, stepY) {
    if (this.filters.hasFocus()) {
      if (stepY !== 0) this.filters.move(stepY);
    } else if (stepY < 0 && (this.shelf?.isOnFirstRow() ?? true)) this.filters.enter();
    else this.shelf?.move(stepX, stepY);
  }

  confirm(event) {
    if (this.filters.isTyping()) {
      if (event?.key !== SPACE) this.filters.leave();
    } else if (this.filters.hasFocus()) this.filters.press();
  }

  listenKeys() {
    const step = (stepX, stepY) => (event) => {
      if (this.filters.isTyping() && !isArrow(event)) return;
      this.navigate(stepX, stepY);
    };
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: step(0, -1),
      down: step(0, 1),
      left: step(-1, 0),
      right: step(1, 0),
      confirm: (event) => this.confirm(event),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.filters.stop();
    });
  }
}
