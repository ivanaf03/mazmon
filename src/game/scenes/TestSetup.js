import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createSetupDescriptions } from '../testRoom/setupDescriptions.js';
import { TEST_SETUP_KEY, defaultSetup, setupChoices } from '../testRoom/setupOptions.js';
import { setupRowDefinitions } from '../testRoom/setupRows.js';
import { addBackControl } from '../ui/backControl.js';
import { openChoiceMenu } from '../ui/choiceMenu.js';
import { shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { createButton } from '../ui/kit/button.js';
import { createForm } from '../ui/kit/form.js';
import { createPanel } from '../ui/kit/panel.js';
import { sideNames } from '../rooms/place.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = {
  titleY: 12,
  titleHeight: 27,
  startY: 250,
  startHeight: 17,
  startWidth: 120,
  helpY: 270,
  helpHeight: 14,
  panel: { x: 6, y: 23, width: 468, height: 218 },
  form: { x: 10, y: 24, width: 460, rowHeight: 12, labelWidth: 142 },
  back: { x: 4, y: 2, origin: [0, 0] },
};
const PICKER_SCENE = 'PokemonPicker';
const SINGLE_STEP = 1;

export class TestSetup extends Phaser.Scene {
  constructor() {
    super('TestSetup');
  }

  init(data) {
    this.rowIndex = data?.rowIndex ?? 0;
    this.balance = this.registry.get('balance');
    this.text = this.registry.get('text');
    this.setup = { ...defaultSetup(this.balance), ...this.registry.get(TEST_SETUP_KEY) };
  }

  create() {
    const text = this.text.testRoom;
    const centerX = VIEW.width / 2;
    const title = this.add.text(centerX, LAYOUT.titleY, text.title, TEXT_STYLES.title);
    shrinkText(title.setOrigin(0.5), { height: LAYOUT.titleHeight });
    createPanel(this, LAYOUT.panel);
    this.form = createForm(this, {
      ...LAYOUT.form,
      definitions: this.rowDefinitions(),
      onFocus: (index) => {
        this.rowIndex = index;
        this.startButton.setFocused(false);
      },
    });
    this.startButton = createButton(this, {
      x: centerX,
      y: LAYOUT.startY,
      width: LAYOUT.startWidth,
      maxHeight: LAYOUT.startHeight,
      label: text.start,
      onPress: () => this.start(),
      onHover: () => this.focusRow(this.form.size),
    });
    const help = this.add.text(centerX, LAYOUT.helpY, text.help, TEXT_STYLES.muted);
    shrinkText(help.setOrigin(0.5, 1), { height: LAYOUT.helpHeight });
    addBackControl(this, {
      ...LAYOUT.back,
      label: this.text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    this.listenKeys();
    this.focusRow(this.rowIndex);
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
      }),
      doorSides: sideNames(this.registry.get('roomLayout')),
      getSetup: () => this.setup,
      save: (changes) => this.save(changes),
      openPicker: (request) => this.openPicker(request),
      openChoices: (request) => openChoiceMenu(this, request),
    });
  }

  listenKeys() {
    const stepOf = (event) => (event?.shiftKey ? this.balance.testRoom.largeStep : SINGLE_STEP);
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => this.moveFocus(-SINGLE_STEP),
      down: () => this.moveFocus(SINGLE_STEP),
      left: (event) => this.form.change(-stepOf(event)),
      right: (event) => this.form.change(stepOf(event)),
      confirm: () => this.confirm(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  moveFocus(step) {
    this.focusRow(Phaser.Math.Wrap(this.rowIndex + step, 0, this.form.size + 1));
  }

  focusRow(index) {
    this.rowIndex = index;
    const isStart = index === this.form.size;
    this.form.focus(isStart ? null : index);
    this.startButton.setFocused(isStart);
  }

  save(changes) {
    this.setup = { ...this.setup, ...changes };
    this.registry.set(TEST_SETUP_KEY, this.setup);
    this.form.refresh();
  }

  confirm() {
    if (this.rowIndex === this.form.size) this.startButton.press();
    else this.form.press();
  }

  openPicker({ key, role, pokemonIds, allowNone }) {
    this.registry.set(TEST_SETUP_KEY, this.setup);
    goTo(this, PICKER_SCENE, {
      setupKey: key,
      title: fillTemplate(this.text.testRoom.pickTitle, { role }),
      currentId: this.setup[key],
      pokemonIds,
      allowNone,
      rowIndex: this.rowIndex,
    });
  }

  start() {
    this.registry.set(TEST_SETUP_KEY, this.setup);
    goTo(this, 'Dungeon', { testRoom: this.setup });
  }
}
