import Phaser from 'phaser';
import { createPortraitLoader } from '../assets/portraits.js';
import { HUD_KEYS, HUD_SCENE } from '../run/runFlow.js';
import { fillTemplate } from '../ui/format.js';
import { drawMinimap, minimapSize } from '../ui/minimap.js';
import { SIDE_PANEL_WIDTH, TEXT_STYLES } from '../ui/style.js';
import { createTeamPanel } from '../ui/teamPanel.js';

const MARGIN = 2;
const TEAM_PANEL_TOP = 14;

export class Hud extends Phaser.Scene {
  constructor() {
    super(HUD_SCENE);
  }

  create() {
    const pokedex = this.registry.get('pokedex');
    const balance = this.registry.get('balance');
    this.text = this.registry.get('text').run;
    const titleX = SIDE_PANEL_WIDTH + (this.scale.width - SIDE_PANEL_WIDTH) / 2;
    this.title = this.add.text(titleX, 0, '', TEXT_STYLES.body).setOrigin(0.5, 0);
    this.minimap = this.add.graphics();
    this.portraits = createPortraitLoader(this, pokedex.typeChart);
    this.teamPanel = createTeamPanel(this, {
      x: MARGIN,
      y: TEAM_PANEL_TOP,
      slotCount: balance.team.maxSize,
      portraits: this.portraits,
      pokedex,
      text: this.text,
    });
    this.drawRoom(this.registry.get(HUD_KEYS.room));
    this.teamPanel.draw(this.registry.get(HUD_KEYS.team) ?? null);
    this.listen(HUD_KEYS.room, (value) => this.drawRoom(value));
    this.listen(HUD_KEYS.team, (value) => this.teamPanel.draw(value));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.portraits.stop());
  }

  update() {
    this.teamPanel.updateCooldowns(this.time.now);
  }

  listen(key, draw) {
    const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + key;
    const handler = (parent, value) => draw(value);
    this.registry.events.on(eventName, handler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.registry.events.off(eventName, handler),
    );
  }

  drawRoom(room) {
    if (!room) return;
    const floor = fillTemplate(this.text.floor, { floor: room.floor });
    this.title.setText(fillTemplate(this.text.title, { floor, room: room.name }));
    const origin = { x: MARGIN, y: this.scale.height - MARGIN - minimapSize(room.grid).height };
    drawMinimap(this.minimap, room, origin);
  }
}
