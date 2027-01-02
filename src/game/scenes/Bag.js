import Phaser from 'phaser';
import { REVIVE_ID } from '../../core/run/revives.js';
import { listenNavigation, slotHandlers } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { BAG_TABS, TAB_ORDER, createBagModel } from '../bag/bagModel.js';
import { openCompareView } from '../bag/compareView.js';
import { createItemShelf } from '../bag/itemShelf.js';
import { createTeamRows } from '../bag/teamRows.js';
import { BAG_SCENE } from '../run/bagControl.js';
import { createTextFitter } from '../ui/fitText.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { createTabs } from '../ui/kit/tabs.js';
import { usesLargerText } from '../ui/largerText.js';
import { TEXT_STYLES } from '../ui/theme.js';

const PANEL = { width: 464, height: 254 };
const LAYOUT = {
  title: { x: 10, y: 4 },
  tabs: { x: 60, y: 4 },
  close: { x: 454, y: 4, origin: [1, 0] },
  items: { x: 10, y: 25 },
  team: { x: 192, y: 25, width: 262 },
  helpY: 236,
  textWidth: 174,
};
const TAB_INTENT = 'nextList';
const SHELF_COLUMNS = 5;
const SHELF_HEIGHT = { normal: 134, larger: 90 };
const DESCRIPTION_GAP = 5;
const CLOSE_WIDTH = 100;
const NO_ITEM = null;

export class Bag extends Phaser.Scene {
  constructor() {
    super(BAG_SCENE);
  }

  init(data) {
    this.request = data;
    this.pokedex = this.registry.get('pokedex');
    this.text = this.registry.get('text');
    this.model = createBagModel({
      access: data.access,
      pokedex: this.pokedex,
      balance: this.registry.get('balance'),
      text: this.text,
    });
    this.tab = data.tab ?? this.model.startingTab();
    this.sections = this.model.sections(this.tab);
    this.itemId = NO_ITEM;
    this.shelf = null;
    this.compare = null;
    this.closed = false;
  }

  create() {
    addDim(this);
    const { text } = this;
    const area = addCenteredPanel(this, PANEL.width, PANEL.height);
    const at = ({ x, y }) => ({ x: area.x + x, y: area.y + y });
    const label = (position, content, style) => {
      const { x, y } = at(position);
      return this.add.text(x, y, content, style);
    };
    label(LAYOUT.title, text.bag.title, TEXT_STYLES.accent);
    createTabs(this, {
      ...at(LAYOUT.tabs),
      width: PANEL.width - LAYOUT.tabs.x - LAYOUT.title.x,
      labels: this.model.tabLabels(),
      current: TAB_ORDER.indexOf(this.tab),
      intent: TAB_INTENT,
      reserved: CLOSE_WIDTH,
      onSelect: (index) => this.openTab(TAB_ORDER[index]),
    });
    createButton(this, {
      ...LAYOUT.close,
      ...at(LAYOUT.close),
      variant: BUTTON_VARIANTS.plain,
      label: text.bag.close,
      sound: SOUND_EVENTS.back,
      onPress: () => this.close(),
    });
    label({ x: LAYOUT.title.x, y: LAYOUT.helpY }, this.helpText(), TEXT_STYLES.muted);
    this.shelfHeight = usesLargerText(this) ? SHELF_HEIGHT.larger : SHELF_HEIGHT.normal;
    const descriptionY = LAYOUT.items.y + this.shelfHeight + DESCRIPTION_GAP;
    const description = label({ x: LAYOUT.items.x, y: descriptionY }, '', {
      ...TEXT_STYLES.body,
      wordWrap: { width: LAYOUT.textWidth },
    });
    this.describe = createTextFitter(description, {
      height: LAYOUT.helpY - descriptionY - DESCRIPTION_GAP,
    });
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.rows = createTeamRows(this, {
      ...at(LAYOUT.team),
      width: LAYOUT.team.width,
      keyTexts: this.request.access.team().members.map((member, index) => text.run.slotKeys[index]),
      slot: this.model.slotOf(this.tab),
      portraits: this.portraits,
      levelText: text.run.level,
      onPick: (index) => this.useItem(index),
      onHeldHover: (held) => this.describeHeld(held),
      onRemove: (held) => this.remove(held),
      onMove: (move) => this.moveHeld(move),
    });
    this.rows.show(this.model.rows(this.tab, NO_ITEM));
    if (this.sections.length === 0) this.showEmpty(label);
    else this.showItems(at(LAYOUT.items));
    this.listenKeys();
  }

  helpText() {
    const { help } = this.text.bag;
    return this.tab === BAG_TABS.use ? help.use : help.equip;
  }

  openTab(tab) {
    if (this.compare || this.closed) return;
    this.scene.restart({ ...this.request, tab });
  }

  showEmpty(label) {
    label(LAYOUT.items, this.text.bag.empty[this.tab], {
      ...TEXT_STYLES.muted,
      wordWrap: { width: LAYOUT.textWidth },
    });
  }

  showItems(position) {
    this.shelf = createItemShelf(this, {
      ...position,
      columns: SHELF_COLUMNS,
      height: this.shelfHeight,
      sections: this.sections,
      dropTargets: this.rows.dropTargets,
      onFocus: ({ id }) => this.selectItem(id),
      onPreview: ({ description }) => this.describe(description),
      onGive: (index) => this.rows.pick(index),
    });
    const ids = this.sections.flatMap(({ items }) => items.map(({ id }) => id));
    this.shelf.focus(Math.max(ids.indexOf(this.request.itemId), 0));
  }

  selectItem(id) {
    this.itemId = id;
    this.rows.show(this.model.rows(this.tab, id));
  }

  describeHeld(held) {
    if (held) this.describe(held.description);
    else if (this.shelf) this.shelf.preview();
    else this.describe('');
  }

  listenKeys() {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      left: () => this.moveSideways(-1),
      right: () => this.moveSideways(1),
      up: () => this.moveVertically(-1),
      down: () => this.moveVertically(1),
      confirm: () => this.confirm(),
      remove: () => this.removeFocused(),
      back: () => this.goBack(),
      bag: () => this.dismiss(),
      ...slotHandlers((index) => this.rows.pick(index)),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.portraits.stop();
    });
  }

  moveSideways(step) {
    if (this.compare) this.compare.move(step);
    else if (this.rows.hasFocus()) this.leaveRows(step);
    else if (step > 0 && (this.shelf?.isAtRightEdge() ?? true)) this.rows.focusFirst();
    else this.shelf?.move(step, 0);
  }

  leaveRows(step) {
    if (step < 0) this.rows.blur();
  }

  moveVertically(step) {
    if (this.compare) return;
    if (this.rows.hasFocus()) this.rows.move(step);
    else this.shelf?.move(0, step);
  }

  confirm() {
    if (this.compare) this.compare.confirm();
    else if (this.rows.hasFocus()) this.rows.confirm();
    else this.rows.focusFirst();
  }

  goBack() {
    playSound(this, SOUND_EVENTS.back);
    if (this.compare) this.closeCompare();
    else if (this.rows.hasFocus()) this.rows.blur();
    else this.close();
  }

  useItem(index) {
    if (this.compare || this.closed) return;
    if (this.tab !== BAG_TABS.use) this.equip(index);
    else if (this.itemId === REVIVE_ID) this.revive(index);
    else this.openCompare(index, this.itemId);
  }

  equip(index) {
    const { itemId } = this;
    this.changeHeld(() => this.hold(index, this.model.slotOf(this.tab), itemId));
  }

  removeFocused() {
    if (!this.compare) this.rows.removeFocused();
  }

  remove({ index, slot }) {
    this.changeHeld(() => this.hold(index, slot, null));
  }

  moveHeld({ from, to, slot, itemId }) {
    const replaced = this.request.access.team().members[to][slot];
    this.changeHeld(() => {
      this.hold(from, slot, null);
      this.hold(to, slot, itemId);
      if (replaced !== null) this.hold(from, slot, replaced);
    });
  }

  hold(index, slot, itemId) {
    this.request.access.equip({ index, slot, itemId });
  }

  changeHeld(change) {
    if (this.closed) return;
    this.closed = true;
    change();
    this.registry.get('audio').play(SOUND_EVENTS.itemFound);
    this.scene.restart({ ...this.request, tab: this.tab, itemId: this.itemId });
  }

  revive(index) {
    this.closed = true;
    this.request.access.revive(index);
    this.registry.get('audio').play(SOUND_EVENTS.revived);
    this.scene.restart(this.request);
  }

  openCompare(index, stoneType) {
    const row = this.model.rows(BAG_TABS.use, stoneType)[index];
    this.compare = openCompareView(this, {
      row,
      stoneType,
      targets: this.model.targetsOf(row, stoneType),
      statsOf: this.model.statsOf,
      typeChart: this.pokedex.typeChart,
      portraits: this.portraits,
      text: this.text,
      onCancel: () => this.closeCompare(),
      onConfirm: (target) => this.evolve({ index, stoneType, from: row.pokemon, to: target }),
    });
  }

  closeCompare() {
    this.compare.destroy();
    this.compare = null;
  }

  evolve({ index, stoneType, from, to }) {
    if (this.closed) return;
    this.closed = true;
    this.scene.start('Evolution', {
      fromId: from.id,
      toId: to.id,
      stoneType,
      commit: () => this.request.access.evolve({ index, stoneType, targetId: to.id }),
      onDone: { scene: BAG_SCENE, data: this.request },
    });
  }

  dismiss() {
    playSound(this, SOUND_EVENTS.back);
    this.close();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.request.onClose();
    this.scene.stop();
  }
}
