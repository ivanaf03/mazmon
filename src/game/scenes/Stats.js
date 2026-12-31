import Phaser from 'phaser';
import { hasPlayed } from '../../core/stats/playerStats.js';
import { addBackControl } from '../ui/backControl.js';
import { addPage } from '../ui/kit/backdrop.js';
import { createButton } from '../ui/kit/button.js';
import { addCenteredPanel } from '../ui/kit/overlay.js';
import { createTabs } from '../ui/kit/tabs.js';
import { goTo } from '../ui/sceneTransition.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { showCreaturesTab } from '../stats/creaturesTab.js';
import { showProgressTab } from '../stats/progressTab.js';
import { showHistoryTab } from '../stats/historyTab.js';
import { showSummaryTab } from '../stats/summaryTab.js';
import { addTorches } from '../menu/torch.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const TABS = [
  { key: 'summary', show: showSummaryTab },
  { key: 'progress', show: showProgressTab },
  { key: 'creatures', show: showCreaturesTab },
  { key: 'history', show: showHistoryTab },
];
const EMPTY = { width: 300, height: 110, messageOffset: 34, buttonOffset: 80, buttonWidth: 140 };

export class Stats extends Phaser.Scene {
  constructor() {
    super('Stats');
  }

  init(data) {
    this.tabIndex = data?.tab ?? 0;
  }

  create() {
    addPage(this);
    const text = this.registry.get('text');
    const { stats } = this.registry.get('collection');
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    if (!hasPlayed(stats)) {
      this.showEmpty(text);
      return;
    }
    createTabs(this, {
      ...WIKI_LAYOUT.tabs,
      labels: TABS.map((tab) => text.stats.tabs[tab.key]),
      current: this.tabIndex,
      onSelect: (index) => goTo(this, 'Stats', { tab: index }),
    });
    TABS[this.tabIndex].show(this, { stats, text, pokedex: this.registry.get('pokedex') });
  }

  showEmpty(text) {
    addTorches(this);
    this.add.text(SPACING.medium, SPACING.tiny, text.stats.title, TEXT_STYLES.accent);
    const area = addCenteredPanel(this, EMPTY.width, EMPTY.height);
    this.add
      .text(VIEW.width / 2, area.y + EMPTY.messageOffset, text.stats.empty, {
        ...TEXT_STYLES.body,
        align: 'center',
        lineSpacing: SPACING.tiny,
      })
      .setOrigin(0.5);
    const play = createButton(this, {
      x: VIEW.width / 2,
      y: area.y + EMPTY.buttonOffset,
      width: EMPTY.buttonWidth,
      label: text.stats.play,
      onPress: () => goTo(this, 'TeamSelect', {}),
    });
    play.setFocused(true);
    this.input.keyboard.once(`${Phaser.Input.Keyboard.Events.KEY_DOWN}ENTER`, () => play.press());
  }
}
