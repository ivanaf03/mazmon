import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { TRADE_SCENE } from '../special/tradeStop.js';
import { TRADE_ORDER, createTradeModel } from '../trade/tradeModel.js';
import { fillTemplate } from '../ui/format.js';
import { createItemGrid } from '../ui/itemGrid.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { createTabs } from '../ui/kit/tabs.js';
import { TEXT_STYLES } from '../ui/theme.js';

const PANEL = { width: 464, height: 254 };
const LEFT = 10;
const RIGHT = 236;
const LAYOUT = {
  title: { x: LEFT, y: 4 },
  tabs: { x: 70, y: 4 },
  giveTitle: { x: LEFT, y: 24 },
  give: { x: LEFT, y: 44 },
  given: { x: LEFT, y: 156 },
  giveDescription: { x: LEFT, y: 188 },
  takeTitle: { x: RIGHT, y: 24 },
  take: { x: RIGHT, y: 44 },
  takeDescription: { x: RIGHT, y: 88 },
  help: { x: LEFT, y: 236 },
  columnWidth: 212,
};
const CELL = { width: 35, height: 34, gap: 2 };
const GIVE_GRID = { columns: 5, visibleRows: 3, cell: CELL };
const TAB_INTENT = 'interact';

export class Trade extends Phaser.Scene {
  constructor() {
    super(TRADE_SCENE);
  }

  init(data) {
    this.request = data;
    this.text = this.registry.get('text');
    this.model = createTradeModel({
      access: data.access,
      pokedex: this.registry.get('pokedex'),
      balance: this.registry.get('balance'),
      text: this.text,
    });
    this.tab = data.tab ?? this.model.startingTab();
    this.owned = this.model.owned(this.tab);
    this.offers = this.model.offers(this.tab);
    this.given = [];
    this.give = null;
    this.take = null;
    this.active = null;
    this.closed = false;
  }

  create() {
    const { trade } = this.text;
    addDim(this);
    this.area = addCenteredPanel(this, PANEL.width, PANEL.height);
    this.label(LAYOUT.title, trade.title, TEXT_STYLES.accent);
    createTabs(this, {
      ...this.at(LAYOUT.tabs),
      width: PANEL.width - LAYOUT.tabs.x - LEFT,
      labels: TRADE_ORDER.map((tab) => trade.tabs[tab]),
      current: TRADE_ORDER.indexOf(this.tab),
      intent: TAB_INTENT,
      onSelect: (index) => this.openTab(TRADE_ORDER[index]),
    });
    this.label(LAYOUT.help, trade.help, TEXT_STYLES.muted);
    if (this.model.isUsed(this.tab)) this.label(LAYOUT.giveTitle, trade.done, TEXT_STYLES.success);
    else this.showTrade();
    this.listenKeys();
  }

  at({ x, y }) {
    return { x: this.area.x + x, y: this.area.y + y };
  }

  label(position, content, style = TEXT_STYLES.body) {
    const { x, y } = this.at(position);
    const wordWrap = { width: LAYOUT.columnWidth };
    const isWide = position === LAYOUT.help || position === LAYOUT.title;
    return this.add.text(x, y, content, isWide ? style : { ...style, wordWrap });
  }

  showTrade() {
    this.label(LAYOUT.takeTitle, this.text.trade.take, TEXT_STYLES.accent);
    this.takeDescription = this.label(LAYOUT.takeDescription, '');
    this.showOwned();
    this.take = createItemGrid(this, {
      ...this.at(LAYOUT.take),
      columns: this.offers.length,
      cell: CELL,
      items: this.offers,
      onFocus: (index) => this.focusOffer(index),
      onPick: (index) => this.pickOffer(index),
    });
    if (this.give) this.give.focus(0);
    else this.take.focus(0);
  }

  showOwned() {
    const { trade } = this.text;
    const count = this.model.needed(this.tab);
    if (!this.model.canPay(this.tab)) {
      const missing = fillTemplate(trade.missing[this.tab], { count });
      this.label(LAYOUT.giveTitle, missing, TEXT_STYLES.muted);
      return;
    }
    const title = fillTemplate(trade.give[this.tab], { count });
    this.label(LAYOUT.giveTitle, title, TEXT_STYLES.accent);
    this.givenLabel = this.label(LAYOUT.given, '');
    this.giveDescription = this.label(LAYOUT.giveDescription, '', TEXT_STYLES.muted);
    this.give = createItemGrid(this, {
      ...this.at(LAYOUT.give),
      ...GIVE_GRID,
      items: this.owned,
      onFocus: (index) => this.focusOwned(index),
      onPick: (index) => this.pickOwned(index),
    });
    this.drawGiven();
  }

  focusOwned(index) {
    this.active = this.give;
    this.take?.blur();
    this.giveDescription.setText(this.owned[index].description);
  }

  focusOffer(index) {
    this.active = this.take;
    this.give?.blur();
    this.takeDescription.setText(this.offers[index].description);
  }

  isPaid() {
    return this.given.length === this.model.needed(this.tab);
  }

  pickOwned(index) {
    const { id, count } = this.owned[index];
    const used = this.given.filter((givenId) => givenId === id).length;
    if (!this.isPaid() && used < count) this.given = [...this.given, id];
    else if (used > 0) this.given = this.given.toSpliced(this.given.lastIndexOf(id), 1);
    this.drawGiven();
    if (this.isPaid()) this.take.focus(0);
  }

  pickOffer(index) {
    if (this.closed || !this.give) return;
    if (!this.isPaid()) {
      this.givenLabel.setText(this.text.trade.first);
      return;
    }
    this.closed = true;
    this.model.trade(this.tab, { given: this.given, received: this.offers[index].id });
    this.registry.get('audio').play(SOUND_EVENTS.itemFound);
    this.scene.restart({ ...this.request, tab: this.tab });
  }

  drawGiven() {
    const { trade, listSeparator } = this.text;
    const nameOf = (id) => this.owned.find((entry) => entry.id === id).name;
    const names = this.given.map(nameOf).join(listSeparator) || trade.nothing;
    this.givenLabel.setText(fillTemplate(trade.given, { names }));
  }

  openTab(tab) {
    if (this.closed) return;
    this.scene.restart({ ...this.request, tab });
  }

  listenKeys() {
    const stop = listenNavigation(this.input.keyboard, {
      left: () => this.moveSideways(-1),
      right: () => this.moveSideways(1),
      up: () => this.active?.move(0, -1),
      down: () => this.active?.move(0, 1),
      confirm: () => this.confirm(),
      back: () => this.goBack(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  moveSideways(step) {
    const leavesGive = this.active === this.give && step > 0 && this.give?.isAtRightEdge();
    const leavesTake = this.active === this.take && step < 0 && this.take?.current() === 0;
    if (leavesGive) this.take.focus(0);
    else if (leavesTake && this.give) this.give.focus(0);
    else this.active?.move(step, 0);
  }

  confirm() {
    if (!this.active) return;
    const index = this.active.current();
    if (this.active === this.give) this.pickOwned(index);
    else this.pickOffer(index);
  }

  goBack() {
    if (this.given.length === 0) {
      this.close();
      return;
    }
    this.given = this.given.slice(0, -1);
    this.drawGiven();
    this.give.focus(0);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.request.onClose();
    this.scene.stop();
  }
}
