import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { TRADE_SCENE } from '../special/tradeStop.js';
import { createOfferList } from '../trade/offerList.js';
import { TRADE_ORDER, createTradeModel, toggleGiven } from '../trade/tradeModel.js';
import { addBackControl } from '../ui/backControl.js';
import { createTextFitter } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { createItemGrid } from '../ui/itemGrid.js';
import { createButton } from '../ui/kit/button.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { createTabs } from '../ui/kit/tabs.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const PANEL = { width: 464, height: 254 };
const LEFT = 10;
const RIGHT = 172;
const LAYOUT = {
  title: { x: LEFT, y: 4 },
  close: { x: PANEL.width - LEFT, y: 4, origin: [1, 0] },
  tabs: { x: 70, y: 4 },
  giveTitle: { x: LEFT, y: 24, width: 154 },
  give: { x: LEFT, y: 40 },
  description: { x: LEFT, y: 150, width: 444 },
  takeTitle: { x: RIGHT, y: 24, width: 282 },
  take: { x: RIGHT, y: 40, width: 282 },
  confirm: { x: 313, y: 217, width: 140 },
  help: { x: LEFT, y: 236, width: 444 },
};
const GIVE_GRID = { columns: 4, visibleRows: 3, cell: { width: 35, height: 34, gap: 2 } };
const TAB_INTENT = 'nextList';
const ZONES = { give: 'give', take: 'take', confirm: 'confirm' };
const NOT_CHOSEN = null;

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
    this.needed = this.model.needed(this.tab);
    this.given = [];
    this.received = NOT_CHOSEN;
    this.give = null;
    this.take = null;
    this.zone = null;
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
    addBackControl(this, {
      ...LAYOUT.close,
      ...this.at(LAYOUT.close),
      label: this.text.close,
      onBack: () => this.close(),
    });
    if (this.model.isUsed(this.tab)) {
      this.label(LAYOUT.giveTitle, trade.done, TEXT_STYLES.success);
      return;
    }
    this.label(LAYOUT.help, trade.help, TEXT_STYLES.muted);
    this.showTrade();
    this.listenKeys();
  }

  at({ x, y }) {
    return { x: this.area.x + x, y: this.area.y + y };
  }

  label(position, content, style = TEXT_STYLES.body) {
    const { x, y } = this.at(position);
    return this.add.text(x, y, content, { ...style, wordWrap: { width: position.width } });
  }

  showTrade() {
    const { trade } = this.text;
    this.label(LAYOUT.takeTitle, trade.take, TEXT_STYLES.accent);
    this.confirmButton = createButton(this, {
      ...LAYOUT.confirm,
      ...this.at(LAYOUT.confirm),
      label: trade.confirm,
      onPress: () => this.trade(),
    });
    const description = this.label(LAYOUT.description, '');
    this.describe = createTextFitter(description, {
      height: LAYOUT.confirm.y - LAYOUT.description.y - SPACING.small,
    });
    this.take = createOfferList(this, {
      ...LAYOUT.take,
      ...this.at(LAYOUT.take),
      offers: this.offers,
      onPick: (index) => this.pickOffer(index),
      onPreview: (index) => this.describe(this.offers[index].description),
    });
    this.showOwned();
    this.focusZone(this.give ? ZONES.give : ZONES.take);
    this.drawChoice();
  }

  showOwned() {
    if (!this.model.canPay(this.tab)) {
      const missing = this.text.trade.missing[this.tab];
      this.label(
        LAYOUT.giveTitle,
        fillTemplate(missing, { count: this.needed }),
        TEXT_STYLES.muted,
      );
      return;
    }
    this.giveTitle = this.label(LAYOUT.giveTitle, '', TEXT_STYLES.accent);
    this.give = createItemGrid(this, {
      ...this.at(LAYOUT.give),
      ...GIVE_GRID,
      items: this.owned,
      onPreview: (index) => this.describe(this.owned[index].description),
      onPick: (index) => this.pickOwned(index),
    });
  }

  isPaid() {
    return this.given.length === this.needed;
  }

  isReady() {
    return this.isPaid() && this.received !== NOT_CHOSEN;
  }

  focusZone(zone, index = 0) {
    this.zone = zone;
    if (zone === ZONES.give) this.give.focus(index);
    else this.give?.blur();
    if (zone === ZONES.take) this.take.focus(index);
    else this.take.blur();
    this.confirmButton.setFocused(zone === ZONES.confirm);
  }

  pickOwned(index) {
    this.focusZone(ZONES.give, index);
    this.given = toggleGiven(this.given, this.owned[index], this.needed);
    this.drawChoice();
    if (this.isPaid()) this.focusNext();
  }

  pickOffer(index) {
    this.focusZone(ZONES.take, index);
    if (!this.give) return;
    this.received = index;
    this.take.choose(index);
    this.drawChoice();
    this.focusNext();
  }

  focusNext() {
    if (this.isReady()) this.focusZone(ZONES.confirm);
    else if (this.isPaid()) this.focusZone(ZONES.take);
    else this.focusZone(ZONES.give);
  }

  drawChoice() {
    this.confirmButton.setDisabled(!this.isReady());
    if (!this.give) return;
    const countOf = ({ id }) => this.given.filter((givenId) => givenId === id).length;
    this.give.setMarks(this.owned.map(countOf));
    const progress = { count: this.needed, given: this.given.length };
    this.giveTitle.setText(fillTemplate(this.text.trade.give[this.tab], progress));
  }

  trade() {
    if (this.closed || !this.isReady()) return;
    this.closed = true;
    this.model.trade(this.tab, {
      given: this.given,
      received: this.offers[this.received].id,
    });
    this.registry.get('audio').play(SOUND_EVENTS.itemFound);
    this.scene.restart({ ...this.request, tab: this.tab });
  }

  openTab(tab) {
    if (this.closed) return;
    this.scene.restart({ ...this.request, tab });
  }

  listenKeys() {
    const stop = listenNavigation(this.input.keyboard, {
      left: () => this.moveSideways(-1),
      right: () => this.moveSideways(1),
      up: () => this.moveVertically(-1),
      down: () => this.moveVertically(1),
      confirm: () => this.confirm(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  moveSideways(step) {
    const isInGive = this.zone === ZONES.give;
    if (isInGive && step > 0 && this.give.isAtRightEdge()) this.focusZone(ZONES.take);
    else if (isInGive) this.give.move(step, 0);
    else if (step < 0 && this.give) this.focusZone(ZONES.give);
  }

  moveVertically(step) {
    if (this.zone === ZONES.confirm) {
      if (step < 0) this.focusZone(ZONES.take, this.offers.length - 1);
      return;
    }
    const list = this.zone === ZONES.give ? this.give : this.take;
    if (step > 0 && list.isAtBottom() && this.isReady()) this.focusZone(ZONES.confirm);
    else if (this.zone === ZONES.give) this.give.move(0, step);
    else this.take.move(step);
  }

  confirm() {
    if (this.zone === ZONES.give) this.pickOwned(this.give.current());
    else if (this.zone === ZONES.take) this.pickOffer(this.take.current());
    else this.confirmButton.press();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.request.onClose();
    this.scene.stop();
  }
}
