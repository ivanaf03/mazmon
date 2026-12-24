import Phaser from 'phaser';
import { HUD_KEYS, HUD_SCENE } from '../run/runFlow.js';
import { fillTemplate } from '../ui/format.js';
import { drawMinimap, minimapSize } from '../ui/minimap.js';
import { FILLS, TEXT_STYLES } from '../ui/style.js';

const MARGIN = 4;
const HEALTH_BAR = { width: 80, height: 6, textGap: 6 };

export class Hud extends Phaser.Scene {
  constructor() {
    super(HUD_SCENE);
  }

  create() {
    this.text = this.registry.get('text').run;
    const { width, height } = this.scale;
    this.title = this.add.text(width / 2, 0, '', TEXT_STYLES.body).setOrigin(0.5, 0);
    this.healthBar = this.add.graphics();
    this.healthBarY = height - MARGIN - HEALTH_BAR.height;
    this.healthText = this.add
      .text(MARGIN + HEALTH_BAR.width + HEALTH_BAR.textGap, height, '', TEXT_STYLES.body)
      .setOrigin(0, 1);
    this.minimap = this.add.graphics();
    this.drawRoom(this.registry.get(HUD_KEYS.room));
    this.drawHealth(this.registry.get(HUD_KEYS.health));
    this.listen(HUD_KEYS.room, (value) => this.drawRoom(value));
    this.listen(HUD_KEYS.health, (value) => this.drawHealth(value));
  }

  listen(key, draw) {
    const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + key;
    const handler = (parent, value) => draw(value);
    this.registry.events.on(eventName, handler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.registry.events.off(eventName, handler));
  }

  drawRoom(room) {
    if (!room) return;
    const floor = fillTemplate(this.text.floor, { floor: room.floor });
    this.title.setText(fillTemplate(this.text.title, { floor, room: room.name }));
    const origin = { x: this.scale.width - MARGIN - minimapSize(room.grid).width, y: MARGIN };
    drawMinimap(this.minimap, room, origin);
  }

  drawHealth(health) {
    if (!health) return;
    const ratio = health.max > 0 ? health.current / health.max : 0;
    this.healthBar.clear();
    this.healthBar.fillStyle(FILLS.barTrack).fillRect(MARGIN, this.healthBarY, HEALTH_BAR.width, HEALTH_BAR.height);
    this.healthBar.fillStyle(FILLS.barFill).fillRect(MARGIN, this.healthBarY, HEALTH_BAR.width * ratio, HEALTH_BAR.height);
    this.healthText.setText(fillTemplate(this.text.health, health));
  }
}
