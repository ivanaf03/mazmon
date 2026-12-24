import Phaser from 'phaser';
import { formatSeed } from '../../core/random/seed.js';
import { listenNavigation } from '../../platform/input.js';
import { createButton } from '../ui/button.js';
import { fillTemplate } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/style.js';

const LAYOUT = { titleY: 80, floorY: 130, seedY: 150, backY: 200 };

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data) {
    const text = this.registry.get('text').gameOver;
    const centerX = this.scale.width / 2;
    const toMenu = () => this.scene.start('Menu');
    this.add.text(centerX, LAYOUT.titleY, text.outcomes[data.outcome], TEXT_STYLES.title).setOrigin(0.5);
    this.add.text(centerX, LAYOUT.floorY, fillTemplate(text.floor, { floor: data.floor }), TEXT_STYLES.body).setOrigin(0.5);
    this.add
      .text(centerX, LAYOUT.seedY, fillTemplate(text.seed, { seed: formatSeed(data.seed) }), TEXT_STYLES.body)
      .setOrigin(0.5);
    createButton(this, { x: centerX, y: LAYOUT.backY, label: text.back, onPress: toMenu });
    const stopNavigation = listenNavigation(this.input.keyboard, { confirm: toMenu, back: toMenu });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }
}
