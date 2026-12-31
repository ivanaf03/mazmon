import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { ACCOUNT_STATUS } from '../../platform/account.js';
import { ACCOUNT_STATE_KEY } from '../account/accountState.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate, formatDuration } from '../ui/format.js';
import { addBackdrop, addHeaderBeam } from '../ui/kit/backdrop.js';
import { createButton } from '../ui/kit/button.js';
import { centeredArea } from '../ui/kit/overlay.js';
import { createPanel } from '../ui/kit/panel.js';
import { createTable } from '../ui/kit/table.js';
import { goTo } from '../ui/sceneTransition.js';
import { trackVisit } from '../ui/sceneVisit.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { WIKI_LAYOUT } from '../wiki/wikiLayout.js';

const TITLE = { x: 8, y: 2 };
const AREA = { x: 7, y: 24, width: 466, height: 204 };
const VISIBLE_ROWS = 12;
const COLUMNS = [
  { key: 'place', x: 8 },
  { key: 'player', x: 70 },
  { key: 'time', x: 230 },
  { key: 'starter', x: 320 },
];
const FOOTER = { y: 249, buttonX: 87, buttonWidth: 160, noteX: 174 };
const MESSAGE_PANEL = { width: 300, height: 136 };
const MESSAGE_BUTTON = { offsetY: 44, width: 160 };

export class Ranking extends Phaser.Scene {
  constructor() {
    super('Ranking');
  }

  create() {
    addBackdrop(this);
    addHeaderBeam(this);
    this.allText = this.registry.get('text');
    this.text = this.allText.ranking;
    this.isVisiting = trackVisit(this);
    this.add.text(TITLE.x, TITLE.y, this.text.title, TEXT_STYLES.accent);
    addBackControl(this, {
      ...WIKI_LAYOUT.back,
      label: this.allText.back,
      onBack: () => goTo(this, 'Menu'),
    });
    this.board = createPanel(this, centeredArea(MESSAGE_PANEL.width, MESSAGE_PANEL.height));
    this.message = this.add
      .text(VIEW.width / 2, VIEW.height / 2, '', {
        ...TEXT_STYLES.body,
        align: 'center',
        lineSpacing: SPACING.tiny,
      })
      .setOrigin(0.5);
    this.open(this.registry.get(ACCOUNT_STATE_KEY).status);
  }

  say(message) {
    this.message.setText(message);
    this.board.setVisible(message !== '');
  }

  open(status) {
    if (status === ACCOUNT_STATUS.disabled) this.say(this.text.disabled);
    else if ([ACCOUNT_STATUS.guest, ACCOUNT_STATUS.expired].includes(status)) this.askSignIn();
    else this.loadEntries();
  }

  askSignIn() {
    this.say(this.text.signedOut);
    this.addAction({
      x: VIEW.width / 2,
      y: VIEW.height / 2 + MESSAGE_BUTTON.offsetY,
      width: MESSAGE_BUTTON.width,
      label: this.allText.account.signIn,
      onPress: () => goTo(this, 'Account'),
    });
  }

  async loadEntries() {
    this.say(this.text.loading);
    try {
      const entries = await this.registry.get('ranking').read();
      if (this.isVisiting()) this.show(entries);
    } catch (error) {
      console.warn('Ranking unavailable', error);
      if (this.isVisiting()) this.say(this.text.failed);
    }
  }

  show(entries) {
    const ranked = entries.filter(({ place }) => place !== null);
    this.say(ranked.length === 0 ? this.text.empty : '');
    if (ranked.length > 0) this.showTable(ranked);
    this.showOwn(entries.find(({ isOwn }) => isOwn));
  }

  showTable(ranked) {
    createTable(this, {
      area: AREA,
      visibleRows: VISIBLE_ROWS,
      columns: COLUMNS.map((column) => ({ ...column, label: this.text.columns[column.key] })),
      entries: ranked.map((entry) => ({
        cells: this.cellsOf(entry),
        colors: entry.isOwn ? this.ownColors() : {},
      })),
    });
  }

  cellsOf({ place, nickname, elapsedMs, starterId, isOwn }) {
    return {
      place: String(place),
      player: isOwn ? fillTemplate(this.text.you, { nickname }) : nickname,
      time: formatDuration(elapsedMs),
      starter: this.registry.get('pokedex').getPokemon(starterId).name,
    };
  }

  ownColors() {
    return Object.fromEntries(COLUMNS.map(({ key }) => [key, TEXT_STYLES.accent.color]));
  }

  showOwn(own) {
    const { text } = this;
    this.add.text(FOOTER.noteX, FOOTER.y, this.noteOf(own), TEXT_STYLES.muted).setOrigin(0, 0.5);
    this.addAction({
      x: FOOTER.buttonX,
      y: FOOTER.y,
      width: FOOTER.buttonWidth,
      label: own ? text.changeNickname : text.chooseNickname,
      onPress: () => goTo(this, 'Nickname', { nickname: own?.nickname ?? '' }),
    });
  }

  noteOf(own) {
    if (!own) return this.text.noNickname;
    if (own.place === null) return fillTemplate(this.text.noTime, own);
    return fillTemplate(this.text.ownPlace, {
      place: own.place,
      time: formatDuration(own.elapsedMs),
    });
  }

  addAction(config) {
    const button = createButton(this, config);
    button.setFocused(true);
    const stop = listenNavigation(this.input.keyboard, { confirm: () => button.press() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }
}
