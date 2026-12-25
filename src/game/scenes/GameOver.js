import Phaser from 'phaser';
import { formatSeed } from '../../core/random/seed.js';
import { listenNavigation } from '../../platform/input.js';
import { createButton } from '../ui/button.js';
import { fillTemplate } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/style.js';

const LAYOUT = { titleY: 80, floorY: 130, seedY: 150, backY: 200 };
const RETURN_TO_MENU_MS = 4000;

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data) {
    const text = this.registry.get('text').gameOver;
    const centerX = this.scale.width / 2;
    let leaving = false;
    const toMenu = () => {
      if (leaving) return;
      leaving = true;
      this.scene.start('Menu');
    };
    this.add
      .text(centerX, LAYOUT.titleY, text.outcomes[data.outcome], TEXT_STYLES.title)
      .setOrigin(0.5);
    if (data.floor !== undefined)
      this.addLine(LAYOUT.floorY, fillTemplate(text.floor, { floor: data.floor }));
    if (data.seed !== undefined)
      this.addLine(LAYOUT.seedY, fillTemplate(text.seed, { seed: formatSeed(data.seed) }));
    createButton(this, { x: centerX, y: LAYOUT.backY, label: text.back, onPress: toMenu });
    const stopNavigation = listenNavigation(this.input.keyboard, { confirm: toMenu, back: toMenu });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
    this.time.delayedCall(RETURN_TO_MENU_MS, toMenu);
  }

  addLine(y, line) {
    this.add.text(this.scale.width / 2, y, line, TEXT_STYLES.body).setOrigin(0.5);
  }
}
