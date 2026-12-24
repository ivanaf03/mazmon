import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createButton } from '../ui/button.js';
import { TEXT_STYLES } from '../ui/style.js';

const TITLE_Y = 80;
const FIRST_OPTION_Y = 150;
const OPTION_SPACING = 22;

export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const text = this.registry.get('text').menu;
    const centerX = this.scale.width / 2;
    this.add.text(centerX, TITLE_Y, text.title, TEXT_STYLES.title).setOrigin(0.5);
    this.options = [
      { label: text.play, target: 'Dungeon', data: { testRoom: null } },
      { label: text.wiki, target: 'Wiki' },
      ...(this.registry.get('devTools') ? [{ label: text.testRoom, target: 'TestSetup' }] : []),
    ];
    this.buttons = this.options.map((option, index) =>
      createButton(this, {
        x: centerX,
        y: FIRST_OPTION_Y + index * OPTION_SPACING,
        label: option.label,
        onPress: () => this.choose(index),
        onOver: () => this.focus(index),
        onOut: () => this.focus(this.focused),
      }),
    );
    this.focus(0);
    this.listenKeys();
  }

  listenKeys() {
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => this.focus(this.focused - 1),
      down: () => this.focus(this.focused + 1),
      confirm: () => this.choose(this.focused),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  focus(index) {
    this.focused = Phaser.Math.Wrap(index, 0, this.buttons.length);
    this.buttons.forEach((button, buttonIndex) => button.setHighlighted(buttonIndex === this.focused));
  }

  choose(index) {
    const { target, data } = this.options[index];
    this.scene.start(target, data);
  }
}
