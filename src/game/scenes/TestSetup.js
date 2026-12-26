import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createSetupDescriptions } from '../testRoom/setupDescriptions.js';
import { TEST_SETUP_KEY, defaultSetup, setupChoices } from '../testRoom/setupOptions.js';
import { createSetupRows } from '../testRoom/setupRowView.js';
import { setupRowDefinitions } from '../testRoom/setupRows.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate } from '../ui/format.js';
import { createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = {
  titleY: 16,
  startY: 242,
  startWidth: 120,
  helpY: 266,
  panel: { x: 6, y: 28, width: 468, height: 202 },
  back: { x: 4, y: 2, origin: [0, 0] },
};
const PICKER_SCENE = 'PokemonPicker';
const SINGLE_STEP = 1;

export class TestSetup extends Phaser.Scene {
  constructor() {
    super('TestSetup');
  }

  init() {
    this.balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.setup = { ...defaultSetup(this.balance), ...this.registry.get(TEST_SETUP_KEY) };
  }

  create() {
    const text = this.text.testRoom;
    const centerX = VIEW.width / 2;
    this.add.text(centerX, LAYOUT.titleY, text.title, TEXT_STYLES.title).setOrigin(0.5);
    createPanel(this, LAYOUT.panel);
    this.rows = createSetupRows(this, this.rowDefinitions());
    createButton(this, {
      x: centerX,
      y: LAYOUT.startY,
      width: LAYOUT.startWidth,
      label: text.start,
      onPress: () => this.start(),
    });
    this.add.text(centerX, LAYOUT.helpY, text.help, TEXT_STYLES.muted).setOrigin(0.5, 1);
    addBackControl(this, {
      ...LAYOUT.back,
      label: this.text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    this.listenKeys();
    this.rows.focus(0);
    this.rows.refresh();
  }

  rowDefinitions() {
    const pokedex = this.registry.get('pokedex');
    return setupRowDefinitions({
      text: this.text.testRoom,
      maxEnemies: this.balance.testRoom.maxEnemies,
      maxLevel: this.balance.experience.maxLevel,
      choices: setupChoices(pokedex),
      describe: createSetupDescriptions({
        pokedex,
        text: this.text,
        roomLayout: this.registry.get('roomLayout'),
      }),
      getSetup: () => this.setup,
      save: (changes) => this.save(changes),
      openPicker: (key, role) => this.openPicker(key, role),
    });
  }

  listenKeys() {
    const stepOf = (event) => (event?.shiftKey ? this.balance.testRoom.largeStep : SINGLE_STEP);
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => this.rows.moveFocus(-SINGLE_STEP),
      down: () => this.rows.moveFocus(SINGLE_STEP),
      left: (event) => this.rows.current().change(-stepOf(event)),
      right: (event) => this.rows.current().change(stepOf(event)),
      confirm: () => this.confirm(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  save(changes) {
    this.setup = { ...this.setup, ...changes };
    this.registry.set(TEST_SETUP_KEY, this.setup);
    this.rows.refresh();
  }

  confirm() {
    const { pick } = this.rows.current();
    if (pick) pick();
    else this.start();
  }

  openPicker(key, role) {
    this.registry.set(TEST_SETUP_KEY, this.setup);
    goTo(this, PICKER_SCENE, {
      setupKey: key,
      title: fillTemplate(this.text.testRoom.pickTitle, { role }),
      currentId: this.setup[key],
    });
  }

  start() {
    this.registry.set(TEST_SETUP_KEY, this.setup);
    goTo(this, 'Dungeon', { testRoom: this.setup });
  }
}
