import Phaser from 'phaser';
import { REVIVE_ID } from '../../core/run/revives.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { BAG_TABS, TAB_ORDER, createBagModel } from '../bag/bagModel.js';
import { openCompareView } from '../bag/compareView.js';
import { createTeamRows } from '../bag/teamRows.js';
import { BAG_SCENE } from '../run/bagControl.js';
import { createItemGrid } from '../ui/itemGrid.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { addCenteredPanel, addDim } from '../ui/kit/overlay.js';
import { createTabs } from '../ui/kit/tabs.js';
import { TEXT_STYLES } from '../ui/theme.js';

const PANEL = { width: 464, height: 254 };
const LAYOUT = {
  title: { x: 10, y: 4 },
  tabs: { x: 60, y: 4 },
  close: { x: 454, y: 4, origin: [1, 0] },
  items: { x: 10, y: 24 },
  description: { x: 10, y: 136 },
  team: { x: 172, y: 24, width: 282 },
  helpY: 236,
  textWidth: 152,
};
const TAB_INTENT = 'interact';
const GRID = { columns: 4, visibleRows: 3, cell: { width: 35, height: 34, gap: 2 } };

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
    this.items = this.model.items(this.tab);
    this.itemId = null;
    this.grid = null;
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
      onSelect: (index) => this.openTab(TAB_ORDER[index]),
    });
    createButton(this, {
      ...LAYOUT.close,
      ...at(LAYOUT.close),
      variant: BUTTON_VARIANTS.plain,
      label: text.bag.close,
      onPress: () => this.close(),
    });
    label({ x: LAYOUT.title.x, y: LAYOUT.helpY }, text.bag.help, TEXT_STYLES.muted);
    this.description = label(LAYOUT.description, '', {
      ...TEXT_STYLES.body,
      wordWrap: { width: LAYOUT.textWidth },
    });
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.rows = createTeamRows(this, {
      ...at(LAYOUT.team),
      width: LAYOUT.team.width,
      count: this.request.access.team().members.length,
      portraits: this.portraits,
      levelText: text.run.level,
      onPick: (index) => this.useItem(index),
    });
    if (this.items.length === 0) this.showEmpty(label);
    else this.showItems(at(LAYOUT.items));
    this.listenKeys();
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
    this.rows.show(this.model.idleRows());
  }

  showItems(position) {
    this.grid = createItemGrid(this, {
      ...position,
      ...GRID,
      items: this.items,
      onFocus: (index) => this.selectItem(index),
      onPreview: (index) => this.description.setText(this.items[index].description),
    });
    const lastUsed = this.items.findIndex(({ id }) => id === this.request.itemId);
    this.grid.focus(Math.max(lastUsed, 0));
  }

  selectItem(index) {
    this.itemId = this.items[index].id;
    this.rows.show(this.model.rows(this.tab, this.itemId));
  }

  listenKeys() {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      left: () => this.moveSideways(-1),
      right: () => this.moveSideways(1),
      up: () => this.moveVertically(-1),
      down: () => this.moveVertically(1),
      confirm: () => this.confirm(),
      back: () => this.goBack(),
      bag: () => this.close(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.portraits.stop();
    });
  }

  moveSideways(step) {
    if (this.compare) this.compare.move(step);
    else if (this.rows.hasFocus()) this.leaveRows(step);
    else if (step > 0 && this.grid?.isAtRightEdge()) this.rows.focusFirst();
    else this.grid?.move(step, 0);
  }

  leaveRows(step) {
    if (step < 0) this.rows.blur();
  }

  moveVertically(step) {
    if (this.compare) return;
    if (this.rows.hasFocus()) this.rows.move(step);
    else this.grid?.move(0, step);
  }

  confirm() {
    if (this.compare) this.compare.confirm();
    else if (this.rows.hasFocus()) this.rows.confirm();
    else this.rows.focusFirst();
  }

  goBack() {
    if (this.compare) this.closeCompare();
    else if (this.rows.hasFocus()) this.rows.blur();
    else this.close();
  }

  useItem(index) {
    if (this.compare || this.closed) return;
    if (this.tab === BAG_TABS.equip) this.equip(index);
    else if (this.itemId === REVIVE_ID) this.revive(index);
    else this.openCompare(index, this.itemId);
  }

  equip(index) {
    this.closed = true;
    this.request.access.equip({ index, ...this.model.equipChange(this.itemId) });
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

  close() {
    if (this.closed) return;
    this.closed = true;
    this.request.onClose();
    this.scene.stop();
  }
}
